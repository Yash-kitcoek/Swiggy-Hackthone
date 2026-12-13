'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

interface DemoToolsDrawerProps {
  onClose: () => void;
}

const PASSCODE_KEY = 'demo-tools-passcode';

export function DemoToolsDrawer({ onClose }: DemoToolsDrawerProps) {
  const [executing, setExecuting] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  // The admin types the demo passcode here. It is kept only for this browser tab
  // (sessionStorage) and sent as a header; it is never part of the client bundle.
  const [passcode, setPasscode] = useState('');

  useEffect(() => {
    try {
      setPasscode(sessionStorage.getItem(PASSCODE_KEY) ?? '');
    } catch {
      // storage unavailable: the admin just types it again
    }
  }, []);

  const updatePasscode = (value: string) => {
    setPasscode(value);
    try {
      sessionStorage.setItem(PASSCODE_KEY, value);
    } catch {
      // ignore
    }
  };

  const executeTool = async (action: string, label: string) => {
    setExecuting(action);
    setMessage(null);

    try {
      const response = await fetch('/api/admin/demo-tools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-demo-passcode': passcode },
        body: JSON.stringify({ action }),
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 503) {
        setMessage({ type: 'error', text: data.error || 'Enter the demo passcode first' });
      } else if (response.ok) {
        setMessage({ type: 'success', text: data.message || `${label} completed` });
      } else {
        setMessage({ type: 'error', text: data.error || `${label} failed` });
      }
    } catch (error) {
      setMessage({ type: 'error', text: `Failed to execute ${label}` });
    } finally {
      setExecuting(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-xl overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Demo Tools</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Message */}
          {message && (
            <div
              className={`mb-6 p-4 rounded-lg ${
                message.type === 'success'
                  ? 'bg-green-50 text-green-800 border border-green-200'
                  : 'bg-red-50 text-red-800 border border-red-200'
              }`}
            >
              {message.text}
            </div>
          )}

          {/* Passcode */}
          <div className="mb-6">
            <Input
              label="Demo passcode"
              type="password"
              autoComplete="off"
              value={passcode}
              onChange={(e) => updatePasscode(e.target.value)}
              helperText="Required for every tool below. Kept only in this browser tab."
            />
          </div>

          {/* Tools */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Time Simulation</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  variant="outline"
                  fullWidth
                  onClick={() => executeTool('advance-15min', 'Advance time 15 minutes')}
                  disabled={executing !== null}
                >
                  {executing === 'advance-15min' ? 'Advancing...' : '⏩ Advance 15 Minutes'}
                </Button>
                <Button
                  variant="outline"
                  fullWidth
                  onClick={() => executeTool('advance-1hour', 'Advance time 1 hour')}
                  disabled={executing !== null}
                >
                  {executing === 'advance-1hour' ? 'Advancing...' : '⏩⏩ Advance 1 Hour'}
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Drop Management</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  variant="outline"
                  fullWidth
                  onClick={() => executeTool('create-sample-drop', 'Create sample drop')}
                  disabled={executing !== null}
                >
                  {executing === 'create-sample-drop' ? 'Creating...' : '➕ Create Sample Drop'}
                </Button>
                <Button
                  variant="outline"
                  fullWidth
                  onClick={() => executeTool('lock-eligible-drops', 'Lock eligible drops')}
                  disabled={executing !== null}
                >
                  {executing === 'lock-eligible-drops' ? 'Locking...' : '🔒 Lock Eligible Drops'}
                </Button>
                <Button
                  variant="outline"
                  fullWidth
                  onClick={() => executeTool('fulfill-locked-drops', 'Fulfill locked drops')}
                  disabled={executing !== null}
                >
                  {executing === 'fulfill-locked-drops' ? 'Fulfilling...' : '✅ Fulfill Locked Drops'}
                </Button>
                <Button
                  variant="outline"
                  fullWidth
                  onClick={() => executeTool('process-expired', 'Process expired drops')}
                  disabled={executing !== null}
                >
                  {executing === 'process-expired' ? 'Processing...' : '⌛ Process Expired Drops'}
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Data Management</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  variant="outline"
                  fullWidth
                  onClick={() => executeTool('reset-db', 'Reset database')}
                  disabled={executing !== null}
                >
                  {executing === 'reset-db' ? 'Resetting...' : '🔄 Reset & Reseed DB'}
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Drop Merge (Demo)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-gray-600 mb-3">
                  Merge compatible drops to form larger groups
                </p>
                <Button
                  variant="outline"
                  fullWidth
                  onClick={() => executeTool('merge-drops', 'Merge compatible drops')}
                  disabled={executing !== null}
                >
                  {executing === 'merge-drops' ? 'Merging...' : '🔗 Merge Compatible Drops'}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
