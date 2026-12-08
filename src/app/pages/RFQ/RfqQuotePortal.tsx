import { FormEvent, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router";
import { URL as API_URL, formatDateDDMMYYYY } from "@/ApiHelper";

const API_BASE: string = API_URL.localurl.replace(/\/$/, "");

const money = (n: unknown) =>
  Number(n || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

type ApiOptions = { method?: string; body?: unknown; session?: string };

// Backend: successResponse -> { ..., data }, errorResponse -> { ..., message }
// This helper returns `data` directly and throws an Error on failure.
async function api(
  path: string,
  { method = "GET", body, session }: ApiOptions = {}
): Promise<any> {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      apitoken: "2ed1b72407c91c22dc7bd2b729f67145", // remove if the public routes do not check apitoken
      ...(session ? { "x-rfq-session": session } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json: any = {};
  try {
    json = await res.json();
  } catch (_) {}
  const failed =
    !res.ok ||
    json.success === false ||
    json.status === false ||
    (typeof json.status === "number" && json.status >= 400);
  if (failed) {
    throw new Error(json.message || json.error || "Something went wrong.");
  }
  return json.data ?? json;
}

export default function RfqQuotePortal() {
  const { token } = useParams();
  const base = `/rfq-public/${token}`;

  const [step, setStep] = useState<"loading" | "verify" | "form" | "done" | "invalid">("loading");
  const [info, setInfo] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [session, setSession] = useState("");
  const [form, setForm] = useState<any>(null);
  const [rates, setRates] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // 1) link check: GET /rfq-public/:token
  useEffect(() => {
    api(base)
      .then((d) => {
        setInfo(d);
        if (d.expired) {
          setError("This link has expired. Please contact the company for a new link.");
          setStep("invalid");
        } else if (d.locked) {
          setError("Too many incorrect attempts. This link is locked. Please contact the company.");
          setStep("invalid");
        } else if (d.quoteStatus === "Submitted") {
          setStep("done");
        } else {
          setStep("verify");
        }
      })
      .catch((e: Error) => {
        setError(e.message);
        setStep("invalid");
      });
  }, [base]);

  // 2) email verify: POST /:token/verify -> sessionToken, phir GET /:token/form
  const verify = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const d = await api(`${base}/verify`, { method: "POST", body: { email } });
      setSession(d.sessionToken);
      const f = await api(`${base}/form`, { session: d.sessionToken });
      setForm(f);
      const pre: Record<string, string> = {};
      (f.items || []).forEach((it: any) => {
        if (Number(it.rate) > 0) pre[it.rfqItemId] = String(it.rate);
      });
      setRates(pre);
      setStep(f.quoteStatus === "Submitted" ? "done" : "form");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const lines = useMemo<any[]>(
    () =>
      (form?.items || []).map((it: any) => {
        const rate = Number(rates[it.rfqItemId]) || 0;
        const amount = rate * Number(it.qty || 0);
        const gst = (amount * Number(it.gstPct || 0)) / 100;
        return { ...it, rate, amount, gst, total: amount + gst };
      }),
    [form, rates]
  );

  const grand = lines.reduce((s: number, l: any) => s + l.total, 0);
  const missing = lines.filter((l) => !(l.rate > 0)).length;

  // 3) submit: POST /:token/submit  body: { items: [{ rfqItemId, rate }] }
  const submit = async () => {
    setError("");
    if (missing > 0) {
      setError(`Please enter a rate for every item (${missing} remaining).`);
      return;
    }
    setBusy(true);
    try {
      await api(`${base}/submit`, {
        method: "POST",
        session,
        body: {
          items: lines.map((l) => ({ rfqItemId: l.rfqItemId, rate: l.rate })),
        },
      });
      setStep("done");
    } catch (err: any) {
      setError(err.message);
      if (/session expired/i.test(err.message)) {
        setSession("");
        setStep("verify");
      }
    } finally {
      setBusy(false);
    }
  };

  const rfqNo = form?.rfqNumber || info?.rfqNumber;

  return (
    <div className="rqp">
      <style>{css}</style>

      <header className="rqp-top">
        <div className="rqp-brand">Request for Quotation</div>
        {rfqNo && <div className="rqp-no">{rfqNo}</div>}
      </header>

      <main className="rqp-main">
        {step === "loading" && <p className="rqp-muted">Checking link…</p>}

        {step === "invalid" && (
          <section className="rqp-card rqp-narrow">
            <h1>This link is not valid</h1>
            <p className="rqp-muted">
              {error || "This link has expired or is incorrect."} Please contact the
              purchase team for a new link.
            </p>
          </section>
        )}

        {step === "verify" && (
          <section className="rqp-card rqp-narrow">
            <h1>Verify your email</h1>
            <p className="rqp-muted">
              {info?.companyName ? `RFQ from ${info.companyName}. ` : ""}
              To fill in the quotation, enter the email address this link was sent to
              {info?.emailHint ? ` (${info.emailHint})` : ""}.
            </p>
            <form onSubmit={verify}>
              <label htmlFor="rqp-email">Email</label>
              <input
                id="rqp-email"
                type="email"
                required
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
              />
              {error && <div className="rqp-err">{error}</div>}
              <button className="rqp-btn" disabled={busy}>
                {busy ? "Verifying…" : "Verify email"}
              </button>
            </form>
          </section>
        )}

        {step === "form" && form && (
          <>
            <section className="rqp-card rqp-meta">
              <div>
                <span>Company</span>
                <b>{form.companyName || "-"}</b>
              </div>
              <div>
                <span>RFQ date</span>
                <b>{formatDateDDMMYYYY(form.rfqDate)}</b>
              </div>
              <div>
                <span>Supplier</span>
                <b>{form.supplierName || "-"}</b>
              </div>
            </section>

            <section className="rqp-card">
              <h2>Enter item rates</h2>
              <div className="rqp-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Item code</th>
                      <th>Item name</th>
                      <th>HSN</th>
                      <th>Unit</th>
                      <th className="r">Qty</th>
                      <th className="r">GST %</th>
                      <th className="r">Rate</th>
                      <th className="r">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((l, i) => (
                      <tr key={l.rfqItemId}>
                        <td>{i + 1}</td>
                        <td>{l.itemCode}</td>
                        <td>{l.itemName}</td>
                        <td>{l.hsnCode}</td>
                        <td>{l.unit}</td>
                        <td className="r">{l.qty}</td>
                        <td className="r">{l.gstPct}</td>
                        <td className="r">
                          <input
                            className="rqp-rate"
                            type="number"
                            min="0"
                            step="0.01"
                            inputMode="decimal"
                            aria-label={`Rate for ${l.itemName}`}
                            value={rates[l.rfqItemId] ?? ""}
                            onChange={(e) =>
                              setRates((p) => ({ ...p, [l.rfqItemId]: e.target.value }))
                            }
                          />
                        </td>
                        <td className="r">{money(l.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={8} className="r">
                        Grand total (incl. GST)
                      </td>
                      <td className="r">{money(grand)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>

            {error && <div className="rqp-err">{error}</div>}
            <div className="rqp-actions">
              <span className="rqp-muted">
                {missing > 0 ? `${missing} item(s) still need a rate` : "All rates entered"}
              </span>
              <button className="rqp-btn" onClick={submit} disabled={busy}>
                {busy ? "Submitting…" : "Submit quotation"}
              </button>
            </div>
          </>
        )}

        {step === "done" && (
          <section className="rqp-card rqp-narrow">
            <h1>Quotation submitted</h1>
            <p className="rqp-muted">
              Your quotation has been submitted. Thank you. No further changes can
              be made through this link.
            </p>
          </section>
        )}
      </main>
    </div>
  );
}

const css = `
.rqp{--p:#7c0fd6;--pd:#5b0aa0;--ink:#1d1730;--mut:#6b6580;--line:#e6e1f0;--bg:#f6f4fb;
  min-height:100vh;background:var(--bg);color:var(--ink);font-family:Inter,system-ui,sans-serif}
.rqp *{box-sizing:border-box}
.rqp-top{display:flex;justify-content:space-between;align-items:center;gap:12px;
  padding:14px 24px;background:#fff;border-bottom:1px solid var(--line)}
.rqp-brand{font-weight:700;color:var(--p);font-size:18px}
.rqp-no{font-weight:600;font-size:14px}
.rqp-main{max-width:1100px;margin:0 auto;padding:24px 16px 48px;display:grid;gap:16px}
.rqp-card{background:#fff;border:1px solid var(--line);border-radius:10px;padding:20px}
.rqp-narrow{max-width:460px;margin:40px auto 0;width:100%}
.rqp h1{font-size:22px;margin:0 0 8px}
.rqp h2{font-size:17px;margin:0 0 12px}
.rqp-muted{color:var(--mut);font-size:14px;margin:0 0 14px;line-height:1.5}
.rqp label{display:block;font-size:13px;font-weight:600;margin:10px 0 6px}
.rqp input{width:100%;padding:10px 12px;border:1px solid var(--line);
  border-radius:8px;font:inherit;background:#fff;color:var(--ink)}
.rqp input:focus,.rqp-btn:focus-visible{outline:2px solid var(--p);outline-offset:1px}
.rqp-btn{margin-top:14px;padding:11px 20px;border:0;border-radius:8px;background:var(--p);
  color:#fff;font-weight:600;font-size:15px;cursor:pointer}
.rqp-btn:hover:not(:disabled){background:var(--pd)}
.rqp-btn:disabled{opacity:.6;cursor:not-allowed}
.rqp-err{margin-top:12px;padding:10px 12px;border-radius:8px;background:#fdecec;color:#a11d1d;font-size:14px}
.rqp-meta{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px}
.rqp-meta span{display:block;font-size:12px;color:var(--mut);margin-bottom:2px}
.rqp-scroll{overflow:auto;max-height:60vh}
.rqp table{width:100%;border-collapse:collapse;font-size:14px;min-width:820px}
.rqp th,.rqp td{padding:9px 10px;border-bottom:1px solid var(--line);text-align:left;white-space:nowrap}
.rqp td:nth-child(3){white-space:normal;min-width:160px}
.rqp th{background:#faf8fe;font-weight:600;font-size:13px;position:sticky;top:0;z-index:1}
.rqp .r{text-align:right}
.rqp tfoot td{font-weight:700;border-bottom:0;background:#faf8fe}
.rqp tfoot td{position:sticky;bottom:0}
.rqp-rate{width:110px!important;text-align:right;padding:7px 9px!important}
.rqp-actions{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.rqp-actions .rqp-btn{margin-top:0}
@media (prefers-reduced-motion:no-preference){.rqp-btn{transition:background .15s}}
`;