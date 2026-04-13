import { FileText } from 'lucide-react'

function AuthLayout({ children }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-8">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-navy-900 rounded-lg flex items-center justify-center">
              <FileText className="w-8 h-8 text-white" />
            </div>
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}

export default AuthLayout
