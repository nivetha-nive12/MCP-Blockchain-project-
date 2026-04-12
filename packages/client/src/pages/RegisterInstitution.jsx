import React, { useState } from 'react';
import { Building2, Mail, MapPin, Phone, Globe, Users, FileText, CheckCircle, AlertCircle, LogOut } from 'lucide-react';

const RegisterInstitution = ({ contract, wallet, account }) => {
    const [currentStep, setCurrentStep] = useState(1); // 1-5 steps
    const [loading, setLoading] = useState(false);
    const [registrationComplete, setRegistrationComplete] = useState(false);

    const [formData, setFormData] = useState({
        // Step 1: Basic Information
        institutionName: '',
        institutionType: 'University', // University, College, Training Center, Online Academy
        registrationNumber: '',

        // Step 2: Contact Information
        email: '',
        phone: '',
        website: '',
        address: '',
        city: '',
        country: '',

        // Step 3: Details
        foundedYear: '',
        studentCount: '',
        departmentCount: '',
        accreditation: '',

        // Step 4: Documents
        registrationCertificate: null,
        accreditationCertificate: null,
        bankDetails: null,

        // Step 5: Agreement
        agreeToTerms: false,
        agreeToVerification: false
    });

    const [errors, setErrors] = useState({});
    const [docPreview, setDocPreview] = useState({});

    const validateStep = () => {
        const newErrors = {};

        if (currentStep === 1) {
            if (!formData.institutionName) newErrors.institutionName = 'Institution name is required';
            if (!formData.registrationNumber) newErrors.registrationNumber = 'Registration number is required';
        } else if (currentStep === 2) {
            if (!formData.email || !formData.email.includes('@')) newErrors.email = 'Valid email is required';
            if (!formData.phone) newErrors.phone = 'Phone number is required';
            if (!formData.address) newErrors.address = 'Address is required';
            if (!formData.city) newErrors.city = 'City is required';
            if (!formData.country) newErrors.country = 'Country is required';
        } else if (currentStep === 3) {
            if (!formData.foundedYear) newErrors.foundedYear = 'Founded year is required';
            if (!formData.studentCount) newErrors.studentCount = 'Student count is required';
            if (!formData.accreditation) newErrors.accreditation = 'Accreditation cannot be empty';
        } else if (currentStep === 4) {
            if (!formData.registrationCertificate) newErrors.registrationCertificate = 'Registration certificate is required';
            if (!formData.accreditationCertificate) newErrors.accreditationCertificate = 'Accreditation certificate is required';
        } else if (currentStep === 5) {
            if (!formData.agreeToTerms) newErrors.agreeToTerms = 'You must agree to the terms';
            if (!formData.agreeToVerification) newErrors.agreeToVerification = 'You must agree to verification process';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleNext = () => {
        if (validateStep()) {
            setCurrentStep(currentStep + 1);
        }
    };

    const handlePrevious = () => {
        if (currentStep > 1) {
            setCurrentStep(currentStep - 1);
        }
    };

    const handleFileChange = (field, file) => {
        if (file) {
            setFormData(prev => ({ ...prev, [field]: file }));
            const reader = new FileReader();
            reader.onload = (e) => {
                setDocPreview(prev => ({ ...prev, [field]: e.target?.result }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = async () => {
        if (!validateStep()) {
            return;
        }

        try {
            setLoading(true);

            // Actual blockchain registration
            if (contract && wallet) {
                console.log('Registering institution on blockchain:', formData.institutionName);

                // NRA Registry usually requires an admin to register, but here we call the contract
                // Based on ABI: registerInstitution(address _wallet, string _name, bool _isDegreeAwarding)
                const isDegreeAwarding = formData.institutionType === 'University' || formData.institutionType === 'College';

                // New logic: Request registration
                const tx = await contract.applyForRegistration(
                    formData.institutionName,
                    isDegreeAwarding,
                    formData.registrationNumber,
                    formData.email,
                    parseInt(formData.studentCount) || 0
                );

                console.log("Transaction sent:", tx.hash);
                await tx.wait();
                console.log("Transaction confirmed!");
            } else {
                console.warn("Contract not found, falling back to simulation for demo.");
                await new Promise(resolve => setTimeout(resolve, 1500));
            }

            // Show success
            setRegistrationComplete(true);
            alert('Institution application submitted to NRA successfully!');
        } catch (err) {
            console.error('Registration error:', err);
            alert('Registration failed: ' + (err.reason || err.message));
        } finally {
            setLoading(false);
        }
    };

    if (registrationComplete) {
        return (
            <div className="w-full min-h-screen bg-slate-900 flex items-center justify-center px-4">
                <div className="max-w-md text-center">
                    <div className="h-20 w-20 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                        <CheckCircle className="h-10 w-10 text-blue-400" />
                    </div>
                    <h2 className="text-3xl font-bold text-white mb-4">Application Submitted!</h2>
                    <p className="text-slate-400 mb-6">
                        Your institution's application has been sent to the <b>National Registration Authority (NRA)</b>.
                        Please wait for them to review and approve your access to the system.
                    </p>
                    <div className="bg-white/5 border border-white/10 rounded-lg p-6 mb-8">
                        <p className="text-xs font-bold text-slate-400 uppercase mb-2">Institution ID</p>
                        <p className="text-white font-mono text-sm break-all">{account}</p>
                    </div>
                    <button
                        onClick={() => window.location.hash = '#/roles'}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl transition-all flex items-center justify-center gap-3 uppercase text-[10px] tracking-widest"
                    >
                        <LogOut size={16} />
                        EXIT TO PORTAL
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full min-h-screen bg-slate-900">
            {/* Header */}
            <div className="bg-white/5 border-b border-white/10 px-8 py-4">
                <div className="max-w-7xl mx-auto flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-lg shadow-indigo-900/20">A</div>
                        <div>
                            <h1 className="text-xl font-bold text-white tracking-tight leading-none mb-1">ABC DApp</h1>
                            <p className="text-slate-500 text-[9px] font-black uppercase tracking-widest">Register Your Institution</p>
                        </div>
                    </div>
                    <button onClick={() => window.location.hash = '#/roles'} className="p-2.5 bg-rose-500/10 text-rose-500 rounded-xl hover:bg-rose-500 hover:text-white transition-all border border-rose-500/10 flex items-center gap-2 font-bold text-[10px] tracking-widest uppercase">
                        <LogOut size={16} />
                        EXIT
                    </button>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-4xl mx-auto px-8 py-8">
                {/* Progress Steps */}
                <div className="mb-12">
                    <h2 className="text-3xl font-bold text-white mb-8">Register Your Institution</h2>

                    <div className="flex justify-between items-center mb-8">
                        {[1, 2, 3, 4, 5].map((step) => (
                            <React.Fragment key={step}>
                                <div className={`flex flex-col items-center ${step <= currentStep ? 'opacity-100' : 'opacity-50'}`}>
                                    <div className={`h-10 w-10 rounded-full flex items-center justify-center font-bold mb-2 ${step <= currentStep ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-400'}`}>
                                        {step <= currentStep - 1 ? '✓' : step}
                                    </div>
                                    <p className="text-xs font-bold text-slate-400 uppercase text-center">
                                        {step === 1 ? 'Basic Info' : step === 2 ? 'Contact' : step === 3 ? 'Details' : step === 4 ? 'Documents' : 'Verify'}
                                    </p>
                                </div>
                                {step < 5 && (
                                    <div className={`flex-1 h-1 mx-2 ${step < currentStep ? 'bg-blue-600' : 'bg-slate-700'}`}></div>
                                )}
                            </React.Fragment>
                        ))}
                    </div>
                </div>

                {/* Form Content */}
                <div className="bg-white/5 border border-white/10 rounded-2xl p-8 mb-8">
                    {/* Step 1: Basic Information */}
                    {currentStep === 1 && (
                        <div className="space-y-6">
                            <div>
                                <h3 className="text-2xl font-bold text-white mb-6">Basic Institution Information</h3>
                            </div>

                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Institution Name *</label>
                                <input
                                    type="text"
                                    className={`w-full bg-white/5 border rounded-lg px-4 py-3 text-white placeholder-slate-600 font-medium focus:outline-none transition-colors ${errors.institutionName ? 'border-red-500' : 'border-white/10 focus:border-blue-500'}`}
                                    placeholder="e.g. Stanford University"
                                    value={formData.institutionName}
                                    onChange={(e) => setFormData({ ...formData, institutionName: e.target.value })}
                                />
                                {errors.institutionName && <p className="text-red-400 text-xs mt-1">{errors.institutionName}</p>}
                            </div>

                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Institution Type *</label>
                                <select
                                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-slate-600 font-medium focus:outline-none focus:border-blue-500"
                                    value={formData.institutionType}
                                    onChange={(e) => setFormData({ ...formData, institutionType: e.target.value })}
                                >
                                    <option value="University">University</option>
                                    <option value="College">College</option>
                                    <option value="Training Center">Training Center</option>
                                    <option value="Online Academy">Online Academy</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Registration/License Number *</label>
                                <input
                                    type="text"
                                    className={`w-full bg-white/5 border rounded-lg px-4 py-3 text-white placeholder-slate-600 font-medium focus:outline-none transition-colors ${errors.registrationNumber ? 'border-red-500' : 'border-white/10 focus:border-blue-500'}`}
                                    placeholder="e.g. REG-2024-0001"
                                    value={formData.registrationNumber}
                                    onChange={(e) => setFormData({ ...formData, registrationNumber: e.target.value })}
                                />
                                {errors.registrationNumber && <p className="text-red-400 text-xs mt-1">{errors.registrationNumber}</p>}
                            </div>
                        </div>
                    )}

                    {/* Step 2: Contact Information */}
                    {currentStep === 2 && (
                        <div className="space-y-6">
                            <div>
                                <h3 className="text-2xl font-bold text-white mb-6">Contact Information</h3>
                            </div>

                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Email Address *</label>
                                <input
                                    type="email"
                                    className={`w-full bg-white/5 border rounded-lg px-4 py-3 text-white placeholder-slate-600 font-medium focus:outline-none transition-colors ${errors.email ? 'border-red-500' : 'border-white/10 focus:border-blue-500'}`}
                                    placeholder="contact@institution.edu"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                />
                                {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email}</p>}
                            </div>

                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Phone Number *</label>
                                <input
                                    type="tel"
                                    className={`w-full bg-white/5 border rounded-lg px-4 py-3 text-white placeholder-slate-600 font-medium focus:outline-none transition-colors ${errors.phone ? 'border-red-500' : 'border-white/10 focus:border-blue-500'}`}
                                    placeholder="+1 (555) 123-4567"
                                    value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                />
                                {errors.phone && <p className="text-red-400 text-xs mt-1">{errors.phone}</p>}
                            </div>

                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Website</label>
                                <input
                                    type="url"
                                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-slate-600 font-medium focus:outline-none focus:border-blue-500"
                                    placeholder="https://institution.edu"
                                    value={formData.website}
                                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                                />
                            </div>

                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Street Address *</label>
                                <input
                                    type="text"
                                    className={`w-full bg-white/5 border rounded-lg px-4 py-3 text-white placeholder-slate-600 font-medium focus:outline-none transition-colors ${errors.address ? 'border-red-500' : 'border-white/10 focus:border-blue-500'}`}
                                    placeholder="123 University Ave"
                                    value={formData.address}
                                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                />
                                {errors.address && <p className="text-red-400 text-xs mt-1">{errors.address}</p>}
                            </div>

                            <div className="grid grid-cols-2 gap-6">
                                <div>
                                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">City *</label>
                                    <input
                                        type="text"
                                        className={`w-full bg-white/5 border rounded-lg px-4 py-3 text-white placeholder-slate-600 font-medium focus:outline-none transition-colors ${errors.city ? 'border-red-500' : 'border-white/10 focus:border-blue-500'}`}
                                        placeholder="San Francisco"
                                        value={formData.city}
                                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                    />
                                    {errors.city && <p className="text-red-400 text-xs mt-1">{errors.city}</p>}
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Country *</label>
                                    <input
                                        type="text"
                                        className={`w-full bg-white/5 border rounded-lg px-4 py-3 text-white placeholder-slate-600 font-medium focus:outline-none transition-colors ${errors.country ? 'border-red-500' : 'border-white/10 focus:border-blue-500'}`}
                                        placeholder="USA"
                                        value={formData.country}
                                        onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                                    />
                                    {errors.country && <p className="text-red-400 text-xs mt-1">{errors.country}</p>}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Step 3: Institution Details */}
                    {currentStep === 3 && (
                        <div className="space-y-6">
                            <div>
                                <h3 className="text-2xl font-bold text-white mb-6">Institution Details</h3>
                            </div>

                            <div className="grid grid-cols-2 gap-6">
                                <div>
                                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Founded Year *</label>
                                    <input
                                        type="number"
                                        className={`w-full bg-white/5 border rounded-lg px-4 py-3 text-white placeholder-slate-600 font-medium focus:outline-none transition-colors ${errors.foundedYear ? 'border-red-500' : 'border-white/10 focus:border-blue-500'}`}
                                        placeholder="2000"
                                        value={formData.foundedYear}
                                        onChange={(e) => setFormData({ ...formData, foundedYear: e.target.value })}
                                    />
                                    {errors.foundedYear && <p className="text-red-400 text-xs mt-1">{errors.foundedYear}</p>}
                                </div>

                                <div>
                                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Number of Students *</label>
                                    <input
                                        type="number"
                                        className={`w-full bg-white/5 border rounded-lg px-4 py-3 text-white placeholder-slate-600 font-medium focus:outline-none transition-colors ${errors.studentCount ? 'border-red-500' : 'border-white/10 focus:border-blue-500'}`}
                                        placeholder="5000"
                                        value={formData.studentCount}
                                        onChange={(e) => setFormData({ ...formData, studentCount: e.target.value })}
                                    />
                                    {errors.studentCount && <p className="text-red-400 text-xs mt-1">{errors.studentCount}</p>}
                                </div>
                            </div>

                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Number of Departments</label>
                                <input
                                    type="number"
                                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-slate-600 font-medium focus:outline-none focus:border-blue-500"
                                    placeholder="10"
                                    value={formData.departmentCount}
                                    onChange={(e) => setFormData({ ...formData, departmentCount: e.target.value })}
                                />
                            </div>

                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Accreditation Status *</label>
                                <select
                                    className={`w-full bg-white/5 border rounded-lg px-4 py-3 text-white placeholder-slate-600 font-medium focus:outline-none transition-colors ${errors.accreditation ? 'border-red-500' : 'border-white/10 focus:border-blue-500'}`}
                                    value={formData.accreditation}
                                    onChange={(e) => setFormData({ ...formData, accreditation: e.target.value })}
                                >
                                    <option value="">Select accreditation status</option>
                                    <option value="Nationally Accredited">Nationally Accredited</option>
                                    <option value="Regionally Accredited">Regionally Accredited</option>
                                    <option value="Pending Accreditation">Pending Accreditation</option>
                                    <option value="International Accreditation">International Accreditation</option>
                                </select>
                                {errors.accreditation && <p className="text-red-400 text-xs mt-1">{errors.accreditation}</p>}
                            </div>
                        </div>
                    )}

                    {/* Step 4: Document Upload */}
                    {currentStep === 4 && (
                        <div className="space-y-6">
                            <div>
                                <h3 className="text-2xl font-bold text-white mb-6">Upload Documents</h3>
                                <p className="text-slate-400 text-sm mb-6">Please upload required documents for verification</p>
                            </div>

                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Registration Certificate *</label>
                                <div className="relative">
                                    <input
                                        type="file"
                                        accept=".pdf,.jpg,.jpeg,.png"
                                        className="hidden"
                                        id="reg-cert"
                                        onChange={(e) => handleFileChange('registrationCertificate', e.target.files?.[0])}
                                    />
                                    <label htmlFor="reg-cert" className="block cursor-pointer">
                                        <div className={`border-2 border-dashed rounded-lg p-6 text-center hover:border-white/40 transition-colors ${errors.registrationCertificate ? 'border-red-500' : 'border-white/20'}`}>
                                            <FileText className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                                            <p className="text-sm text-slate-400">
                                                {formData.registrationCertificate ? formData.registrationCertificate.name : 'Click to upload'}
                                            </p>
                                        </div>
                                    </label>
                                    {errors.registrationCertificate && <p className="text-red-400 text-xs mt-1">{errors.registrationCertificate}</p>}
                                </div>
                            </div>

                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Accreditation Certificate *</label>
                                <div className="relative">
                                    <input
                                        type="file"
                                        accept=".pdf,.jpg,.jpeg,.png"
                                        className="hidden"
                                        id="accred-cert"
                                        onChange={(e) => handleFileChange('accreditationCertificate', e.target.files?.[0])}
                                    />
                                    <label htmlFor="accred-cert" className="block cursor-pointer">
                                        <div className={`border-2 border-dashed rounded-lg p-6 text-center hover:border-white/40 transition-colors ${errors.accreditationCertificate ? 'border-red-500' : 'border-white/20'}`}>
                                            <FileText className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                                            <p className="text-sm text-slate-400">
                                                {formData.accreditationCertificate ? formData.accreditationCertificate.name : 'Click to upload'}
                                            </p>
                                        </div>
                                    </label>
                                    {errors.accreditationCertificate && <p className="text-red-400 text-xs mt-1">{errors.accreditationCertificate}</p>}
                                </div>
                            </div>

                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Bank Details (Optional)</label>
                                <input
                                    type="file"
                                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-slate-400 focus:outline-none focus:border-blue-500"
                                    onChange={(e) => handleFileChange('bankDetails', e.target.files?.[0])}
                                />
                            </div>
                        </div>
                    )}

                    {/* Step 5: Verification and Agreement */}
                    {currentStep === 5 && (
                        <div className="space-y-6">
                            <div>
                                <h3 className="text-2xl font-bold text-white mb-6">Terms & Verification</h3>
                            </div>

                            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-6">
                                <p className="text-blue-300 text-sm">
                                    Please review and accept the terms and conditions below to complete your registration.
                                </p>
                            </div>

                            <div className="space-y-4">
                                <label className="flex items-start gap-3 cursor-pointer p-4 border border-white/10 rounded-lg hover:bg-white/5 transition-colors">
                                    <input
                                        type="checkbox"
                                        checked={formData.agreeToTerms}
                                        onChange={(e) => setFormData({ ...formData, agreeToTerms: e.target.checked })}
                                        className="mt-1 w-5 h-5 rounded border-white/20 bg-white/5 checked:bg-blue-600"
                                    />
                                    <div>
                                        <p className="text-white font-bold">I agree to the Terms of Service and Privacy Policy *</p>
                                        <p className="text-slate-400 text-sm mt-1">
                                            I understand and accept all terms and conditions of the ABC DApp platform, including data handling and institutional responsibilities.
                                        </p>
                                    </div>
                                </label>
                                {errors.agreeToTerms && <p className="text-red-400 text-xs -mt-2">{errors.agreeToTerms}</p>}

                                <label className="flex items-start gap-3 cursor-pointer p-4 border border-white/10 rounded-lg hover:bg-white/5 transition-colors">
                                    <input
                                        type="checkbox"
                                        checked={formData.agreeToVerification}
                                        onChange={(e) => setFormData({ ...formData, agreeToVerification: e.target.checked })}
                                        className="mt-1 w-5 h-5 rounded border-white/20 bg-white/5 checked:bg-blue-600"
                                    />
                                    <div>
                                        <p className="text-white font-bold">I authorize document verification *</p>
                                        <p className="text-slate-400 text-sm mt-1">
                                            I authorize the ABC DApp to verify all submitted documents with relevant authorities and proceed with validation.
                                        </p>
                                    </div>
                                </label>
                                {errors.agreeToVerification && <p className="text-red-400 text-xs -mt-2">{errors.agreeToVerification}</p>}
                            </div>

                            <div className="bg-white/5 border border-white/10 rounded-lg p-6">
                                <p className="text-sm text-slate-300 mb-4">
                                    <strong>Next Steps:</strong>
                                </p>
                                <ul className="text-sm text-slate-400 space-y-2">
                                    <li>✓ Submit your registration</li>
                                    <li>✓ Await document verification (2-5 business days)</li>
                                    <li>✓ Receive institution wallet address</li>
                                    <li>✓ Begin managing courses and learners</li>
                                </ul>
                            </div>
                        </div>
                    )}
                </div>

                {/* Navigation Buttons */}
                <div className="flex gap-4 justify-between">
                    <button
                        onClick={handlePrevious}
                        disabled={currentStep === 1 || loading}
                        className="px-8 py-3 border border-white/10 text-white font-bold rounded-lg hover:border-white/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Previous
                    </button>

                    <div className="text-slate-400 text-sm flex items-center">
                        Step {currentStep} of 5
                    </div>

                    {currentStep < 5 ? (
                        <button
                            onClick={handleNext}
                            disabled={loading}
                            className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Next
                        </button>
                    ) : (
                        <button
                            onClick={handleSubmit}
                            disabled={loading}
                            className="px-8 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                        >
                            {loading ? 'Registering...' : 'Complete Registration'}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default RegisterInstitution;
