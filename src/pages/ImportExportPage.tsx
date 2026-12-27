import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileJson,
  Info,
  LockKeyhole,
  Upload,
} from 'lucide-react';
import type { DashboardResponse, ModelSchema } from '../types';
import { api } from '../lib/api';
import { downloadFile, exportAccountsCsv } from '../lib/format';
import { StatusPill } from '../components/Brand';

interface ValidationSummary {
  total: number;
  valid: number;
  errors: string[];
  records: unknown[];
  filename: string;
}

export function ImportExportPage({
  data,
  privateMode,
  onImported,
  onNotify,
}: {
  data: DashboardResponse;
  privateMode: boolean;
  onImported: () => void;
  onNotify: (msg: string) => void;
}) {
  const [schema, setSchema] = useState<ModelSchema | null>(null);
  const [schemaError, setSchemaError] = useState('');
  const [validation, setValidation] = useState<ValidationSummary | null>(null);
  const [importing, setImporting] = useState(false);
  const [importSuccess, setImportSuccess] = useState('');
  const [importError, setImportError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api
      .schema()
      .then(setSchema)
      .catch((err) => setSchemaError((err as Error).message));
  }, []);

  function handleDownloadTemplate() {
    if (!schema) {
      onNotify('Model schema is still loading. Please try again in a moment.');
      return;
    }
    const sample = [
      {
        id: 'ACCT-001',
        name: 'Sample Borrower Name',
        amount: 25000,
        dpd: 14,
        consent: false,
        disputed: false,
        hardship: false,
        reminderDelivered: false,
        reminderEngaged: false,
        channel: 'SMS',
        features: Object.fromEntries(
          [...schema.numeric, ...schema.categorical].map((key) => [key, null]),
        ),
      },
    ];
    downloadFile(
      JSON.stringify(sample, null, 2),
      'equicollect-import-template.json',
      'application/json;charset=utf-8',
    );
    onNotify('JSON import template downloaded. Use null for genuinely unknown values.');
  }

  async function inspectFile(file?: File) {
    if (!file) return;
    setImportSuccess('');
    setImportError('');
    setValidation(null);

    if (file.size > 250000) {
      setImportError('File exceeds the 250 KB batch size limit.');
      return;
    }

    try {
      const parsed = JSON.parse(await file.text());
      const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.accounts) ? parsed.accounts : null;
      if (!list) {
        setImportError('Expected a JSON array of accounts or an object with an "accounts" array.');
        return;
      }

      const errors: string[] = [];
      if (list.length < 1 || list.length > 100) {
        errors.push(`Batch contains ${list.length} records. EquiCollect requires 1–100 accounts per batch.`);
      }

      const requiredKeys = schema ? [...schema.numeric, ...schema.categorical] : [];
      let validCount = 0;

      list.forEach((raw: Record<string, unknown>, idx: number) => {
        const rowLabel = typeof raw?.id === 'string' && raw.id ? raw.id : `Row ${idx + 1}`;
        let rowOk = true;
        if (typeof raw?.id !== 'string' || !/^[A-Za-z0-9_-]{1,60}$/.test(raw.id)) {
          errors.push(`${rowLabel}: Invalid account ID (1–60 alphanumeric, _ or -).`);
          rowOk = false;
        }
        if (typeof raw?.name !== 'string' || !raw.name.trim() || raw.name.length > 100) {
          errors.push(`${rowLabel}: Name must be a non-empty string (max 100 chars).`);
          rowOk = false;
        }
        if (typeof raw?.amount !== 'number' || !Number.isFinite(raw.amount) || raw.amount <= 0 || raw.amount > 1e9) {
          errors.push(`${rowLabel}: Amount must be a positive number up to 1,000,000,000.`);
          rowOk = false;
        }
        if (typeof raw?.dpd !== 'number' || !Number.isInteger(raw.dpd) || raw.dpd < 0 || raw.dpd > 3650) {
          errors.push(`${rowLabel}: DPD must be an integer between 0 and 3650.`);
          rowOk = false;
        }
        const features = raw?.features as Record<string, unknown> | undefined;
        if (!features || typeof features !== 'object') {
          errors.push(`${rowLabel}: Missing "features" object.`);
          rowOk = false;
        } else if (requiredKeys.length > 0) {
          const missing = requiredKeys.filter((k) => !(k in features));
          if (missing.length > 0) {
            errors.push(`${rowLabel}: Missing ${missing.length} feature key(s): ${missing.slice(0, 4).join(', ')}${missing.length > 4 ? '…' : ''}.`);
            rowOk = false;
          }
        }
        if (rowOk) validCount++;
      });

      setValidation({
        total: list.length,
        valid: validCount,
        errors,
        records: list,
        filename: file.name,
      });
    } catch {
      setImportError('Could not parse JSON file. Ensure the file contains valid JSON.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function commitImport() {
    if (!validation) return;
    setImporting(true);
    setImportError('');
    setImportSuccess('');
    try {
      const res = await api.importAccounts(validation.records);
      setImportSuccess(`Successfully imported ${res.imported} account${res.imported === 1 ? '' : 's'} into PostgreSQL.`);
      setValidation(null);
      onNotify(`${res.imported} accounts imported transactionally.`);
      onImported();
    } catch (err) {
      setImportError((err as Error).message || 'Import rejected by server.');
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">DATA PIPELINE</span>
          <h1>Import / Export</h1>
          <p>
            Download the exact trained feature template, validate JSON batches of 1–100 accounts,
            import transactionally into PostgreSQL, or export your portfolio as CSV.
          </p>
        </div>
        <div className="page-header__actions">
          <button type="button" className="btn btn--secondary" onClick={handleDownloadTemplate} disabled={!schema}>
            <FileJson size={15} />
            Download JSON Template
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => {
              exportAccountsCsv(data.accounts, data.policies);
              onNotify(`Exported ${data.accounts.length} accounts to CSV.`);
            }}
          >
            <Download size={15} />
            Export Portfolio CSV
          </button>
        </div>
      </div>

      {!privateMode && (
        <div className="notice-bar notice-bar--amber">
          <LockKeyhole size={15} />
          <span>
            <strong>Read-only synthetic demo:</strong> You can download the JSON template, validate
            a batch file locally, and export CSVs. Server-side transactional imports require an
            authenticated private PostgreSQL workspace (<code>POST /api/import</code> returns 403 in demo mode).
          </span>
        </div>
      )}

      <section className="grid-2">
        {/* Import Card */}
        <article className="card">
          <div className="card__header">
            <div>
              <h2>Import JSON Account Batch</h2>
              <p>Transactional validation · 1–100 records · max 250 KB</p>
            </div>
            <StatusPill
              label={privateMode ? 'Private write enabled' : 'Demo read-only'}
              tone={privateMode ? 'emerald' : 'amber'}
            />
          </div>
          <div className="card__body">
            <div
              className={`dropzone ${dragOver ? 'dropzone--active' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                void inspectFile(e.dataTransfer.files?.[0]);
              }}
            >
              <span className="dropzone__icon">
                <Upload size={22} />
              </span>
              <strong>Drag & drop a JSON batch file here</strong>
              <p>Supports an array of account objects or <code>{`{ "accounts": [...] }`}</code></p>
              <button type="button" className="btn btn--secondary btn--sm" onClick={() => fileRef.current?.click()}>
                Choose JSON File
              </button>
              <input
                ref={fileRef}
                type="file"
                hidden
                accept=".json,application/json"
                onChange={(e) => void inspectFile(e.target.files?.[0])}
              />
            </div>

            {importSuccess && (
              <div className="alert alert--emerald" role="status">
                <CheckCircle2 size={16} />
                <span>{importSuccess}</span>
              </div>
            )}

            {importError && (
              <div className="alert alert--rose" role="alert">
                <AlertCircle size={16} />
                <span>{importError}</span>
              </div>
            )}

            {validation && (
              <div className="validation-panel">
                <div className="validation-panel__head">
                  <div>
                    <strong>{validation.filename}</strong>
                    <span>
                      {validation.valid} / {validation.total} records passed client pre-check
                    </span>
                  </div>
                  <StatusPill
                    label={validation.errors.length === 0 ? 'Ready to import' : `${validation.errors.length} issue(s)`}
                    tone={validation.errors.length === 0 ? 'emerald' : 'rose'}
                  />
                </div>

                {validation.errors.length > 0 && (
                  <ul className="validation-errors">
                    {validation.errors.slice(0, 10).map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                    {validation.errors.length > 10 && (
                      <li>…and {validation.errors.length - 10} more error(s).</li>
                    )}
                  </ul>
                )}

                <div className="validation-panel__actions">
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => setValidation(null)}>
                    Clear
                  </button>
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    disabled={importing || !privateMode || validation.errors.length > 0}
                    onClick={() => void commitImport()}
                  >
                    {importing
                      ? 'Importing transactionally…'
                      : privateMode
                        ? `Import ${validation.total} Account${validation.total === 1 ? '' : 's'}`
                        : 'Requires Private Workspace'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </article>

        {/* Export Card */}
        <article className="card">
          <div className="card__header">
            <div>
              <h2>Export Portfolio Data</h2>
              <p>Spreadsheet-safe CSV with formula injection neutralization</p>
            </div>
          </div>
          <div className="card__body export-options">
            <div className="export-row">
              <div>
                <strong>Full Portfolio Export (CSV)</strong>
                <p>
                  Includes {data.accounts.length} account{data.accounts.length === 1 ? '' : 's'}, cure probabilities, personas,
                  recommended actions, and policy eligibility.
                </p>
              </div>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => {
                  exportAccountsCsv(data.accounts, data.policies, 'equicollect-portfolio.csv');
                  onNotify('Full portfolio CSV downloaded.');
                }}
              >
                <Download size={14} /> CSV
              </button>
            </div>

            <div className="export-row">
              <div>
                <strong>Human Review & Disputed Subset (CSV)</strong>
                <p>
                  Exports only accounts requiring manual review or carrying an unresolved dispute.
                </p>
              </div>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => {
                  const subset = data.accounts.filter((a) => a.persona === 'Human review' || a.disputed);
                  exportAccountsCsv(subset, data.policies, 'equicollect-human-review.csv');
                  onNotify(`Exported ${subset.length} review/disputed account(s).`);
                }}
              >
                <Download size={14} /> CSV
              </button>
            </div>

            <div className="export-row">
              <div>
                <strong>Account Import Template (JSON)</strong>
                <p>
                  Generated live from <code>GET /api/schema</code> with all {schema ? schema.numeric.length + schema.categorical.length : 33}{' '}
                  required feature keys set to <code>null</code>.
                </p>
              </div>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                disabled={!schema}
                onClick={handleDownloadTemplate}
              >
                <FileJson size={14} /> JSON
              </button>
            </div>

            <div className="disclaimer-box disclaimer-box--subtle">
              <Info size={15} />
              <span>
                All backend imports are atomic: if a single record in a batch fails validation or
                duplicates an existing ID, the entire transaction rolls back cleanly.
              </span>
            </div>
          </div>
        </article>
      </section>

      {/* Schema Reference */}
      <section className="card">
        <div className="card__header">
          <div>
            <h2>Required Trained Model Schema</h2>
            <p>Fetched directly from <code>GET /api/schema</code>. Every key must be present in imported records (use <code>null</code> for unknown values).</p>
          </div>
          {schema && (
            <span className="chip">
              {schema.numeric.length} numeric · {schema.categorical.length} categorical
            </span>
          )}
        </div>
        <div className="card__body">
          {schemaError ? (
            <div className="alert alert--rose">{schemaError}</div>
          ) : !schema ? (
            <div className="inline-loading">Loading model feature schema…</div>
          ) : (
            <div className="schema-grid">
              <div>
                <h3>Numeric Features ({schema.numeric.length})</h3>
                <div className="tag-cloud">
                  {schema.numeric.map((col) => (
                    <code key={col} className="schema-tag">
                      {col}
                    </code>
                  ))}
                </div>
              </div>
              <div>
                <h3>Categorical Features ({schema.categorical.length})</h3>
                <div className="tag-cloud">
                  {schema.categorical.map((col) => (
                    <code key={col} className="schema-tag schema-tag--blue">
                      {col}
                    </code>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
