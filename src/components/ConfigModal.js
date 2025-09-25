import React, { useState, useEffect } from 'react';
import './ConfigModal.css';

export function ConfigModal({ config, onClose, onSave }) {
  const [formData, setFormData] = useState({
    modelConfig: {
      model: 'qwen/qwen-2.5-72b-instruct',
      base_url: 'https://openrouter.ai/api/v1',
      api_key: '',
      provider: 'openai'
    },
    ...config
  });

  const [isValidating, setIsValidating] = useState(false);
  const [validationResult, setValidationResult] = useState(null);

  useEffect(() => {
    if (config.modelConfig) {
      setFormData(prev => ({
        ...prev,
        modelConfig: { ...prev.modelConfig, ...config.modelConfig }
      }));
    }
  }, [config]);

  const handleInputChange = (section, field, value) => {
    setFormData(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value
      }
    }));
  };

  const validateConfig = async () => {
    if (!formData.modelConfig.api_key.trim()) {
      setValidationResult({ success: false, message: 'API key is required' });
      return;
    }

    setIsValidating(true);
    setValidationResult(null);

    try {
      // Test the API configuration
      const response = await fetch(`${formData.modelConfig.base_url}/chat/completions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${formData.modelConfig.api_key}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://fluxion-ide.com',
          'X-Title': 'Fluxion IDE'
        },
        body: JSON.stringify({
          model: formData.modelConfig.model,
          messages: [{ role: 'user', content: 'Hello' }],
          max_tokens: 10
        })
      });

      if (response.ok) {
        setValidationResult({ success: true, message: 'Configuration is valid!' });
      } else {
        const errorData = await response.json();
        setValidationResult({ 
          success: false, 
          message: `API Error: ${errorData.error?.message || response.statusText}` 
        });
      }
    } catch (error) {
      setValidationResult({ 
        success: false, 
        message: `Connection Error: ${error.message}` 
      });
    } finally {
      setIsValidating(false);
    }
  };

  const handleSave = () => {
    onSave(formData);
  };

  const popularModels = [
    { id: 'qwen/qwen-2.5-72b-instruct', name: 'Qwen 2.5 72B Instruct' },
    { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet' },
    { id: 'openai/gpt-4o', name: 'GPT-4o' },
    { id: 'meta-llama/llama-3.1-70b-instruct', name: 'Llama 3.1 70B Instruct' },
    { id: 'google/gemini-pro-1.5', name: 'Gemini Pro 1.5' }
  ];

  return (
    <div className="config-modal-overlay">
      <div className="config-modal">
        <div className="config-header">
          <h2><i className="bx bx-cog"></i> AI Configuration</h2>
          <button className="close-button" onClick={onClose}>
            <i className="bx bx-x"></i>
          </button>
        </div>

        <div className="config-content">
          <div className="config-section">
            <h3>Model Configuration</h3>
            <p className="config-description">
              Configure your AI model provider and settings. Fluxion uses OpenRouter to access various AI models.
            </p>

            <div className="form-group">
              <label htmlFor="model">Model</label>
              <textarea
                id="model"
                rows={2}
                value={formData.modelConfig.model}
                onChange={(e) => handleInputChange('modelConfig', 'model', e.target.value)}
                className="input"
                placeholder="e.g. qwen/qwen-2.5-72b-instruct"
              />
              <small className="form-help">
                Enter any OpenRouter model identifier. Examples: qwen/qwen-2.5-72b-instruct, anthropic/claude-3.5-sonnet, openai/gpt-4o
              </small>
            </div>

            <div className="form-group">
              <label htmlFor="base_url">Base URL</label>
              <input
                id="base_url"
                type="url"
                value={formData.modelConfig.base_url}
                onChange={(e) => handleInputChange('modelConfig', 'base_url', e.target.value)}
                className="input"
                placeholder="https://openrouter.ai/api/v1"
              />
            </div>

            <div className="form-group">
              <label htmlFor="api_key">API Key</label>
              <input
                id="api_key"
                type="password"
                value={formData.modelConfig.api_key}
                onChange={(e) => handleInputChange('modelConfig', 'api_key', e.target.value)}
                className="input"
                placeholder="Enter your OpenRouter API key"
              />
              <small className="form-help">
                Get your API key from <a href="https://openrouter.ai" target="_blank" rel="noopener noreferrer">OpenRouter</a>
              </small>
            </div>

            <div className="form-group">
              <label htmlFor="provider">Provider</label>
              <select
                id="provider"
                value={formData.modelConfig.provider}
                onChange={(e) => handleInputChange('modelConfig', 'provider', e.target.value)}
                className="input"
              >
                <option value="openai">OpenAI Compatible</option>
                <option value="anthropic">Anthropic</option>
                <option value="google">Google</option>
                <option value="meta">Meta</option>
              </select>
            </div>

            {validationResult && (
              <div className={`validation-result ${validationResult.success ? 'success' : 'error'}`}>
                <i className={`bx ${validationResult.success ? 'bx-check-circle' : 'bx-error-circle'}`}></i> {validationResult.message}
              </div>
            )}

            <div className="form-actions">
              <button
                className="btn btn-secondary"
                onClick={validateConfig}
                disabled={isValidating}
              >
                {isValidating ? (
                  <>
                    <i className="bx bx-loader-alt bx-spin"></i>
                    Validating...
                  </>
                ) : (
                  'Test Configuration'
                )}
              </button>
            </div>
          </div>

          <div className="config-section">
            <h3>Usage Information</h3>
            <div className="usage-info">
              <div className="usage-item">
                <i className="bx bx-dollar usage-icon"></i>
                <div>
                  <strong>Cost</strong>
                  <p>You pay for API usage based on your OpenRouter plan</p>
                </div>
              </div>
              <div className="usage-item">
                <i className="bx bx-lock usage-icon"></i>
                <div>
                  <strong>Privacy</strong>
                  <p>Your code is sent to the AI model for processing</p>
                </div>
              </div>
              <div className="usage-item">
                <i className="bx bx-tachometer usage-icon"></i>
                <div>
                  <strong>Performance</strong>
                  <p>Response time depends on model and server load</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="config-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={handleSave}>
            Save Configuration
          </button>
        </div>
      </div>
    </div>
  );
}
