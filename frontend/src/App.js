import { useState, useEffect } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Link, useLocation } from "react-router-dom";
import axios from "axios";
import { 
  Upload, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  BarChart3, 
  Home,
  Settings,
  Bell,
  Menu,
  X,
  Clock,
  TrendingUp,
  FileCheck,
  Loader2
} from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Sidebar Component
const Sidebar = ({ isMobileOpen, setIsMobileOpen }) => {
  const location = useLocation();
  
  const navItems = [
    { path: "/", label: "Dashboard", icon: Home },
    { path: "/upload", label: "Upload Documents", icon: Upload },
    { path: "/documents", label: "All Documents", icon: FileText },
    { path: "/notifications", label: "Notifications", icon: Bell },
    { path: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <>
      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}
      
      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 h-full w-64 bg-slate-900 text-white z-50
        transform transition-transform duration-200 ease-out
        ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0
      `}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-6 border-b border-slate-800">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold font-sans tracking-tight">Setu-AI</h1>
                <p className="text-xs text-slate-400 mt-1 font-body">Document Intelligence</p>
              </div>
              <button 
                onClick={() => setIsMobileOpen(false)}
                className="lg:hidden p-2 hover:bg-slate-800 rounded-md"
                data-testid="close-sidebar-btn"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsMobileOpen(false)}
                  className={`
                    sidebar-link flex items-center gap-3 px-4 py-3 rounded-md text-sm font-medium
                    ${isActive ? 'active' : 'hover:bg-slate-800'}
                  `}
                  data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <Icon size={20} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Footer */}
          <div className="p-4 border-t border-slate-800">
            <div className="text-xs text-slate-400 space-y-1">
              <p className="font-medium">Version 1.0</p>
              <p>DPDP Act 2023 Compliant</p>
              <p className="mt-2 pt-2 border-t border-slate-800">Powered by Gemini 3 Flash</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

// Dashboard Page
const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/stats`);
      setStats(response.data);
    } catch (error) {
      console.error("Error fetching stats:", error);
    } finally {
      setLoading(false);
    }
  };

  const getConfidenceColor = (score) => {
    if (score >= 90) return "text-green-700";
    if (score >= 70) return "text-orange-600";
    return "text-red-700";
  };

  const statCards = [
    {
      label: "Total Documents",
      value: stats?.total_documents || 0,
      icon: FileText,
      color: "bg-blue-50 border-blue-200 text-blue-700"
    },
    {
      label: "Completed",
      value: stats?.completed || 0,
      icon: CheckCircle2,
      color: "bg-green-50 border-green-200 text-green-700"
    },
    {
      label: "Processing",
      value: stats?.processing || 0,
      icon: Clock,
      color: "bg-orange-50 border-orange-200 text-orange-600"
    },
    {
      label: "Failed",
      value: stats?.failed || 0,
      icon: AlertCircle,
      color: "bg-red-50 border-red-200 text-red-700"
    }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-slate-900" />
      </div>
    );
  }

  return (
    <div className="space-y-8" data-testid="dashboard-page">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold tracking-tight font-sans text-slate-900">Dashboard</h1>
        <p className="text-base text-slate-600 mt-2 font-body">Overview of document processing operations</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div
              key={index}
              className={`stats-card p-6 rounded-lg border-2 ${stat.color} hover-lift`}
              data-testid={`stat-${stat.label.toLowerCase().replace(/\s+/g, '-')}`}
            >
              <div className="flex items-center justify-between mb-3">
                <Icon size={24} />
                <TrendingUp size={16} className="opacity-50" />
              </div>
              <div className="text-3xl font-bold mb-1">{stat.value}</div>
              <div className="text-sm font-medium opacity-75">{stat.label}</div>
            </div>
          );
        })}
      </div>

      {/* Confidence Score Card */}
      <div className="bg-white border-2 border-slate-200 rounded-lg shadow-sm p-6">
        <div className="flex items-center gap-3 mb-4">
          <BarChart3 size={24} className="text-slate-700" />
          <div>
            <h2 className="text-2xl font-semibold font-sans text-slate-900">Average Confidence Score</h2>
            <p className="text-sm text-slate-600 font-body">Accuracy of extracted data across all documents</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className={`text-5xl font-bold ${getConfidenceColor(stats?.average_confidence || 0)}`}>
            {stats?.average_confidence?.toFixed(1) || "0.0"}%
          </div>
          <div className="flex-1">
            <div className="w-full bg-slate-100 rounded-full h-4 overflow-hidden">
              <div
                className={`confidence-bar h-full rounded-full ${
                  (stats?.average_confidence || 0) >= 90 ? 'bg-green-700' :
                  (stats?.average_confidence || 0) >= 70 ? 'bg-orange-600' : 'bg-red-700'
                }`}
                style={{ width: `${stats?.average_confidence || 0}%` }}
              />
            </div>
            <p className="text-xs text-slate-500 mt-2 font-body">
              {(stats?.average_confidence || 0) >= 90 ? 'Excellent accuracy' :
               (stats?.average_confidence || 0) >= 70 ? 'Good accuracy - review recommended' :
               'Low accuracy - manual review required'}
            </p>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Link to="/upload" className="block">
          <div className="bg-slate-900 text-white p-8 rounded-lg hover-lift cursor-pointer">
            <Upload size={32} className="mb-4" />
            <h3 className="text-xl font-semibold mb-2 font-sans">Upload New Documents</h3>
            <p className="text-slate-300 text-sm font-body">Process Aadhaar, RTI, and other government forms</p>
          </div>
        </Link>
        <Link to="/documents" className="block">
          <div className="bg-white border-2 border-slate-200 p-8 rounded-lg hover-lift cursor-pointer">
            <FileCheck size={32} className="mb-4 text-slate-700" />
            <h3 className="text-xl font-semibold mb-2 font-sans text-slate-900">View All Documents</h3>
            <p className="text-slate-600 text-sm font-body">Review and manage processed documents</p>
          </div>
        </Link>
      </div>
    </div>
  );
};

// Upload Page
const UploadPage = () => {
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [documentType, setDocumentType] = useState("aadhaar");

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = async (file) => {
    setUploading(true);
    setUploadResult(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await axios.post(
        `${API}/documents/upload?document_type=${documentType}`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );
      setUploadResult({ success: true, data: response.data });
    } catch (error) {
      console.error("Upload error:", error);
      setUploadResult({ 
        success: false, 
        error: error.response?.data?.detail || "Upload failed" 
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-8" data-testid="upload-page">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold tracking-tight font-sans text-slate-900">Upload Documents</h1>
        <p className="text-base text-slate-600 mt-2 font-body">Upload government forms for AI-powered data extraction</p>
      </div>

      {/* Document Type Selection */}
      <div className="bg-white border-2 border-slate-200 rounded-lg p-6 shadow-sm">
        <label className="block text-sm font-medium text-slate-700 mb-2 font-body">Document Type</label>
        <select
          value={documentType}
          onChange={(e) => setDocumentType(e.target.value)}
          className="w-full md:w-64 px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 font-body"
          data-testid="document-type-select"
        >
          <option value="aadhaar">Aadhaar Enrollment Form</option>
          <option value="rti">RTI Application</option>
          <option value="passport">Passport Application</option>
          <option value="land_record">Land Record</option>
          <option value="other">Other</option>
        </select>
      </div>

      {/* Upload Zone */}
      <div
        className={`upload-zone border-4 border-dashed rounded-lg p-12 text-center ${
          dragActive ? 'drag-active border-slate-900 bg-slate-50' : 'border-slate-300 bg-white'
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        data-testid="upload-zone"
      >
        <input
          type="file"
          id="file-upload"
          className="hidden"
          accept="image/*,.pdf"
          onChange={handleChange}
          disabled={uploading}
        />
        <label
          htmlFor="file-upload"
          className="cursor-pointer"
        >
          <Upload size={64} className="mx-auto text-slate-400 mb-4" />
          <p className="text-xl font-semibold text-slate-700 mb-2 font-sans">
            {uploading ? "Processing..." : "Drop files here or click to browse"}
          </p>
          <p className="text-sm text-slate-500 font-body">Supports JPG, PNG, PDF (up to 10MB)</p>
          <button
            type="button"
            className="mt-6 px-6 py-3 bg-slate-900 text-white rounded-md font-medium hover:bg-slate-800 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={() => document.getElementById('file-upload').click()}
            disabled={uploading}
            data-testid="select-file-btn"
          >
            {uploading ? (
              <span className="flex items-center gap-2">
                <Loader2 className="animate-spin" size={20} />
                Processing...
              </span>
            ) : (
              "Select File"
            )}
          </button>
        </label>
      </div>

      {/* Upload Result */}
      {uploadResult && (
        <div
          className={`p-6 rounded-lg border-2 ${
            uploadResult.success
              ? 'bg-green-50 border-green-200'
              : 'bg-red-50 border-red-200'
          }`}
          data-testid="upload-result"
        >
          <div className="flex items-start gap-3">
            {uploadResult.success ? (
              <CheckCircle2 className="text-green-700 flex-shrink-0" size={24} />
            ) : (
              <AlertCircle className="text-red-700 flex-shrink-0" size={24} />
            )}
            <div className="flex-1">
              <h3 className="font-semibold text-lg mb-2 font-sans">
                {uploadResult.success ? 'Processing Complete!' : 'Upload Failed'}
              </h3>
              {uploadResult.success ? (
                <div className="space-y-2">
                  <p className="text-sm font-body"><strong>Filename:</strong> {uploadResult.data.filename}</p>
                  <p className="text-sm font-body"><strong>Document ID:</strong> {uploadResult.data.document_id}</p>
                  {uploadResult.data.extracted_data && (
                    <div className="mt-4 p-4 bg-white rounded border border-green-200">
                      <p className="font-medium mb-2 font-sans">Extracted Data:</p>
                      <pre className="text-xs font-mono overflow-x-auto whitespace-pre-wrap">
                        {JSON.stringify(uploadResult.data.extracted_data, null, 2)}
                      </pre>
                    </div>
                  )}
                  <Link
                    to="/documents"
                    className="inline-block mt-4 text-sm text-green-700 hover:text-green-800 font-medium underline"
                  >
                    View all documents →
                  </Link>
                </div>
              ) : (
                <p className="text-sm text-red-700 font-body">{uploadResult.error}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Documents List Page
const DocumentsPage = () => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const response = await axios.get(`${API}/documents`);
      setDocuments(response.data);
    } catch (error) {
      console.error("Error fetching documents:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      completed: "bg-green-50 border-green-200 text-green-700",
      processing: "bg-orange-50 border-orange-200 text-orange-600",
      failed: "bg-red-50 border-red-200 text-red-700",
      pending: "bg-slate-50 border-slate-200 text-slate-700"
    };
    return badges[status] || badges.pending;
  };

  const getConfidenceBadge = (score) => {
    if (score >= 90) return "bg-green-50 border-green-200 text-green-700";
    if (score >= 70) return "bg-orange-50 border-orange-200 text-orange-600";
    return "bg-red-50 border-red-200 text-red-700";
  };

  const getAverageConfidence = (confidenceScores) => {
    if (!confidenceScores) return null;
    const scores = Object.values(confidenceScores);
    if (scores.length === 0) return null;
    return scores.reduce((a, b) => a + b, 0) / scores.length;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-slate-900" />
      </div>
    );
  }

  return (
    <div className="space-y-8" data-testid="documents-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold tracking-tight font-sans text-slate-900">All Documents</h1>
          <p className="text-base text-slate-600 mt-2 font-body">{documents.length} documents processed</p>
        </div>
        <Link to="/upload">
          <button
            className="px-6 py-3 bg-slate-900 text-white rounded-md font-medium hover:bg-slate-800 transition-colors duration-200 flex items-center gap-2"
            data-testid="upload-new-btn"
          >
            <Upload size={20} />
            Upload New
          </button>
        </Link>
      </div>

      {/* Documents Table */}
      {documents.length === 0 ? (
        <div className="bg-white border-2 border-slate-200 rounded-lg p-12 text-center">
          <FileText size={64} className="mx-auto text-slate-300 mb-4" />
          <h3 className="text-xl font-semibold text-slate-700 mb-2 font-sans">No documents yet</h3>
          <p className="text-slate-500 mb-6 font-body">Upload your first document to get started</p>
          <Link to="/upload">
            <button className="px-6 py-3 bg-slate-900 text-white rounded-md font-medium hover:bg-slate-800 transition-colors duration-200">
              Upload Document
            </button>
          </Link>
        </div>
      ) : (
        <div className="bg-white border-2 border-slate-200 rounded-lg shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider font-body">Filename</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider font-body">Type</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider font-body">Status</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider font-body">Confidence</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider font-body">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {documents.map((doc) => {
                  const avgConfidence = doc.extracted_data?.confidence_scores 
                    ? getAverageConfidence(doc.extracted_data.confidence_scores)
                    : null;
                  
                  return (
                    <tr key={doc.id} className="hover:bg-slate-50 transition-colors duration-150" data-testid={`document-row-${doc.id}`}>
                      <td className="px-6 py-4 text-sm font-medium text-slate-900 font-body">{doc.filename}</td>
                      <td className="px-6 py-4 text-sm text-slate-600 font-body capitalize">{doc.document_type}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadge(doc.status)}`}>
                          {doc.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {avgConfidence !== null ? (
                          <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getConfidenceBadge(avgConfidence)}`}>
                            {avgConfidence.toFixed(1)}%
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">N/A</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600 font-body">
                        {new Date(doc.uploaded_at).toLocaleDateString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

// Notifications Page (Placeholder)
const NotificationsPage = () => {
  return (
    <div className="space-y-8" data-testid="notifications-page">
      <div>
        <h1 className="text-4xl font-bold tracking-tight font-sans text-slate-900">Notifications</h1>
        <p className="text-base text-slate-600 mt-2 font-body">SMS and WhatsApp alerts configuration</p>
      </div>

      <div className="bg-white border-2 border-slate-200 rounded-lg p-12 text-center">
        <Bell size={64} className="mx-auto text-slate-300 mb-4" />
        <h3 className="text-xl font-semibold text-slate-700 mb-2 font-sans">Coming Soon</h3>
        <p className="text-slate-500 mb-6 font-body max-w-md mx-auto">
          Notification center for SMS and WhatsApp alerts will be available in the next release.
          This feature will enable real-time updates for document processing status.
        </p>
        <div className="inline-flex items-center gap-2 px-6 py-3 bg-slate-50 border-2 border-slate-200 rounded-md text-sm text-slate-600 font-body">
          <Clock size={16} />
          Roadmap: Q2 2026
        </div>
      </div>
    </div>
  );
};

// Settings Page (Placeholder)
const SettingsPage = () => {
  return (
    <div className="space-y-8" data-testid="settings-page">
      <div>
        <h1 className="text-4xl font-bold tracking-tight font-sans text-slate-900">Settings</h1>
        <p className="text-base text-slate-600 mt-2 font-body">Configure your Setu-AI instance</p>
      </div>

      <div className="space-y-6">
        <div className="bg-white border-2 border-slate-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold mb-4 font-sans text-slate-900">Model Configuration</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2 font-body">Current Model</label>
              <div className="px-4 py-3 bg-slate-50 border border-slate-200 rounded-md text-sm font-body">
                Gemini 3 Flash Preview
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2 font-body">Model Adapter Status</label>
              <div className="px-4 py-3 bg-green-50 border border-green-200 rounded-md text-sm text-green-700 font-body">
                ✓ Ready for Sarvam Vision integration
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white border-2 border-slate-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold mb-4 font-sans text-slate-900">Compliance</h3>
          <div className="space-y-2 text-sm font-body">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-green-700" />
              <span>DPDP Act 2023 Compliant</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-green-700" />
              <span>Air-Gapped Deployment Ready</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-green-700" />
              <span>PII Detection Enabled</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Main App Component
function App() {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  return (
    <div className="App">
      <BrowserRouter>
        <Sidebar isMobileOpen={isMobileOpen} setIsMobileOpen={setIsMobileOpen} />
        
        {/* Main Content */}
        <div className="lg:pl-64">
          {/* Top Bar */}
          <div className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200 px-4 py-4 lg:px-8">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setIsMobileOpen(true)}
                className="lg:hidden p-2 hover:bg-slate-100 rounded-md"
                data-testid="open-sidebar-btn"
              >
                <Menu size={24} />
              </button>
              <div className="flex items-center gap-4 ml-auto">
                <div className="text-xs text-slate-500 font-body hidden sm:block">
                  Sovereign AI • DPDP Act 2023
                </div>
              </div>
            </div>
          </div>

          {/* Page Content */}
          <main className="p-4 lg:p-8">
            <div className="max-w-7xl mx-auto">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/upload" element={<UploadPage />} />
                <Route path="/documents" element={<DocumentsPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Routes>
            </div>
          </main>
        </div>
      </BrowserRouter>
    </div>
  );
}

export default App;