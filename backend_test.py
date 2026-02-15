import requests
import sys
import base64
import io
from PIL import Image, ImageDraw, ImageFont
from datetime import datetime
import json

class SetuAITester:
    def __init__(self, base_url="https://sarkari-bridge.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.document_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None, params=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}" if endpoint else f"{self.api_url}/"
        headers = {}
        
        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params)
            elif method == 'POST':
                if files:
                    response = requests.post(url, files=files, params=params)
                else:
                    headers['Content-Type'] = 'application/json'
                    response = requests.post(url, json=data, headers=headers, params=params)
            elif method == 'PUT':
                headers['Content-Type'] = 'application/json'
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
                except:
                    print(f"   Response: {response.text[:200]}...")
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:500]}")

            return success, response.json() if response.text and response.status_code < 500 else {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def create_test_aadhaar_image(self):
        """Create a test Aadhaar-like image with text"""
        # Create a 800x500 image with white background
        img = Image.new('RGB', (800, 500), color='white')
        draw = ImageDraw.Draw(img)
        
        # Try to use a default font, fallback to basic if not available
        try:
            font_large = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 24)
            font_medium = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 18)
            font_small = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 14)
        except:
            font_large = ImageFont.load_default()
            font_medium = ImageFont.load_default()
            font_small = ImageFont.load_default()
        
        # Draw Aadhaar-like content
        draw.rectangle([50, 50, 750, 450], outline='black', width=2)
        
        # Header
        draw.text((300, 70), "AADHAAR", fill='black', font=font_large)
        draw.text((250, 100), "Unique Identification Authority of India", fill='black', font=font_small)
        
        # Sample data
        draw.text((80, 150), "Name: RAJESH KUMAR SHARMA", fill='black', font=font_medium)
        draw.text((80, 180), "DOB: 15/08/1985", fill='black', font=font_medium)
        draw.text((80, 210), "Gender: Male", fill='black', font=font_medium)
        draw.text((80, 240), "Aadhaar Number: 1234 5678 9012", fill='black', font=font_medium)
        
        # Address
        draw.text((80, 280), "Address:", fill='black', font=font_medium)
        draw.text((80, 310), "House No. 123, Sector 45", fill='black', font=font_small)
        draw.text((80, 330), "Gurgaon, Haryana - 122001", fill='black', font=font_small)
        
        # Convert to base64
        buffer = io.BytesIO()
        img.save(buffer, format='JPEG', quality=85)
        img_base64 = base64.b64encode(buffer.getvalue()).decode('utf-8')
        
        return img_base64, buffer.getvalue()

    def test_health_check(self):
        """Test the root endpoint"""
        success, response = self.run_test(
            "Health Check",
            "GET",
            "",
            200
        )
        return success

    def test_initial_stats(self):
        """Test stats endpoint initially"""
        success, response = self.run_test(
            "Initial Stats",
            "GET",
            "stats",
            200
        )
        if success:
            print(f"   Initial stats: {response}")
        return success

    def test_document_upload(self):
        """Test document upload with test image"""
        print("\n📤 Creating test Aadhaar image...")
        img_base64, img_bytes = self.create_test_aadhaar_image()
        
        # Prepare multipart form data
        files = {
            'file': ('test_aadhaar.jpg', img_bytes, 'image/jpeg')
        }
        params = {'document_type': 'aadhaar'}
        
        success, response = self.run_test(
            "Document Upload",
            "POST",
            "documents/upload",
            200,
            files=files,
            params=params
        )
        
        if success and 'document_id' in response:
            self.document_id = response['document_id']
            print(f"   Document ID: {self.document_id}")
            return True
        return False

    def test_get_documents(self):
        """Test getting all documents"""
        success, response = self.run_test(
            "Get All Documents",
            "GET",
            "documents",
            200
        )
        if success:
            print(f"   Found {len(response)} documents")
        return success

    def test_get_specific_document(self):
        """Test getting a specific document"""
        if not self.document_id:
            print("❌ Skipping - No document ID available")
            return False
            
        success, response = self.run_test(
            "Get Specific Document",
            "GET",
            f"documents/{self.document_id}",
            200
        )
        return success

    def test_update_document(self):
        """Test updating document after human review"""
        if not self.document_id:
            print("❌ Skipping - No document ID available")
            return False
            
        update_data = {
            "extracted_data": {
                "name": "RAJESH KUMAR SHARMA (REVIEWED)",
                "aadhaar_number": "1234 5678 9012",
                "dob": "15/08/1985",
                "gender": "Male",
                "address": "House No. 123, Sector 45, Gurgaon, Haryana - 122001",
                "confidence_scores": {
                    "name": 95,
                    "aadhaar_number": 98,
                    "dob": 92,
                    "address": 88
                }
            },
            "reviewed": True
        }
        
        success, response = self.run_test(
            "Update Document",
            "PUT",
            f"documents/{self.document_id}",
            200,
            data=update_data
        )
        return success

    def test_stats_after_upload(self):
        """Test stats after document upload"""
        success, response = self.run_test(
            "Stats After Upload",
            "GET",
            "stats",
            200
        )
        if success:
            print(f"   Updated stats: {response}")
            expected_total = 1
            if response.get('total_documents', 0) >= expected_total:
                print(f"✅ Stats updated correctly - Total: {response.get('total_documents')}")
            else:
                print(f"⚠️  Stats may not be updated - Expected >= {expected_total}, got {response.get('total_documents')}")
        return success

    def test_delete_document(self):
        """Test deleting a document"""
        if not self.document_id:
            print("❌ Skipping - No document ID available")
            return False
            
        success, response = self.run_test(
            "Delete Document",
            "DELETE",
            f"documents/{self.document_id}",
            200
        )
        return success

def main():
    print("🚀 Starting Setu-AI Backend API Tests")
    print("=" * 50)
    
    tester = SetuAITester()
    
    # Run all tests in sequence
    tests = [
        ("Health Check", tester.test_health_check),
        ("Initial Stats", tester.test_initial_stats),
        ("Document Upload", tester.test_document_upload),
        ("Get All Documents", tester.test_get_documents),
        ("Get Specific Document", tester.test_get_specific_document),
        ("Stats After Upload", tester.test_stats_after_upload),
        ("Update Document", tester.test_update_document),
        ("Delete Document", tester.test_delete_document),
    ]
    
    for test_name, test_func in tests:
        try:
            test_func()
        except Exception as e:
            print(f"❌ {test_name} failed with exception: {str(e)}")
    
    # Print final results
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print("⚠️  Some tests failed - check logs above")
        return 1

if __name__ == "__main__":
    sys.exit(main())