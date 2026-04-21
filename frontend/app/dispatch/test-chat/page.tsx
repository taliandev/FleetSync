'use client';

import { useState } from 'react';
import ChatWithDriver from '@/components/ChatWithDriver';

export default function TestChatPage() {
  const [showChat, setShowChat] = useState(false);
  
  // Replace with a real trip ID from your database
  const tripId = 'b1361abd-7d42-42bb-bb78-7bd54c44f8c4'; // Example trip ID

  return (
    <div className="min-h-screen bg-gray-900 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-6">Test Chat Component</h1>
        
        <div className="bg-white rounded-lg p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Instructions:</h2>
          <ol className="list-decimal list-inside space-y-2 text-gray-700">
            <li>Make sure backend is running on port 8080</li>
            <li>Make sure you're logged in as a manager</li>
            <li>Replace the tripId above with a real trip ID</li>
            <li>Click the button below to open chat</li>
            <li>Test sending messages</li>
          </ol>
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-lg p-4">
            <p className="text-gray-600 mb-2">Trip ID: <code className="bg-gray-100 px-2 py-1 rounded">{tripId}</code></p>
            <p className="text-sm text-gray-500">Update this ID in the code to test with your trip</p>
          </div>

          <button
            onClick={() => setShowChat(true)}
            className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            Open Chat with Driver
          </button>

          {showChat && (
            <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-green-800 font-medium">✓ Chat modal should be open now</p>
              <p className="text-sm text-green-600 mt-1">If you don't see it, check the browser console for errors</p>
            </div>
          )}
        </div>
      </div>

      {/* Chat Modal */}
      {showChat && (
        <ChatWithDriver 
          tripId={tripId} 
          onClose={() => setShowChat(false)} 
        />
      )}
    </div>
  );
}
