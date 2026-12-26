import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import api from "../../lib/api";
import { useToast } from "../../hooks/UseToast";
import { useUnbilledTime } from "../../hooks/useUnbilledTime";
import { formatMinutes } from "../../lib/unbilledTime";
import { KanbanBoard } from "./Kanban/KanbanBoard";
import { InvoiceBuilder } from "../Invoices/InvoiceBuilder.tsx";
import { PortalLinkPanel } from "./PortalLinkPanel";
import type { Project, Invoice } from "../../types";
import styles from "./ProjectDetail.module.css";

export default function ProjectDetail() {
  const { projectId } = useParams<{ projectId: string }>();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [project, setProject] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showInvoiceBuilder, setShowInvoiceBuilder] = useState(false);
  const unbilledMinutes = useUnbilledTime(projectId);

  async function fetchProject() {
    try {
      const res = await api.get(`/api/projects/${projectId}`);
      setProject(res.data.data);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const status = err.response?.status;
        if (status === 403 || status === 404) {
          addToast("Project not found or access denied.", "error");
          navigate("/projects");
        } else {
          addToast("Failed to load project.", "error");
        }
      }
    } finally {
      setIsLoading(false);
    }
  }
  useEffect(() => {
    if (projectId) fetchProject();
  }, [projectId]);

  function handleInvoiceCreated(invoice: Invoice) {
    setShowInvoiceBuilder(false);
    navigate(`/invoices/${invoice.id}`);
  }

  function handlePortalUpdate(portalToken: string | null) {
    setProject((prev) =>
      prev ? { ...prev, portal_token: portalToken } : prev,
    );
  }

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <span className={styles.spinner} />
        <p>Loading project...</p>
      </div>
    );
  }

  if (!project || !projectId) return null;

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <div
            className={styles.colorDot}
            style={{
              background: project.color,
              boxShadow: `0 0 8px ${project.color}`,
            }}
          />
          <div>
            <h2 className={styles.projectName}>{project.name}</h2>
            {project.client_name && (
              <p className={styles.clientName}>
                <span className={styles.clientLabel}>Client //</span>
                {project.client_name}
              </p>
            )}
          </div>
        </div>

        <div className={styles.headerRight}>
          {project.budget > 0 && (
            <div className={styles.readout}>
              <span className={styles.readoutLabel}>Budget</span>
              <span className={styles.readoutValue}>
                ${project.budget.toLocaleString()}
              </span>
            </div>
          )}
          {unbilledMinutes !== null && (
            <div className={styles.readout}>
              <span className={styles.readoutLabel}>Unbilled</span>
              <span className={styles.readoutValue}>
                {formatMinutes(unbilledMinutes)}
              </span>
            </div>
          )}
          <div className={styles.readout}>
            <span className={styles.readoutLabel}>Status</span>
            <span className={styles.readoutValue}>
              {project.status.toUpperCase()}
            </span>
          </div>
          <button
            type="button"
            className={styles.invoiceBtn}
            onClick={() => setShowInvoiceBuilder(true)}
          >
            + New Invoice
          </button>
        </div>
      </div>

      <PortalLinkPanel project={project} onUpdate={handlePortalUpdate} />

      <KanbanBoard projectId={projectId} />

      <InvoiceBuilder
        open={showInvoiceBuilder}
        onClose={() => setShowInvoiceBuilder(false)}
        project={project}
        onCreated={handleInvoiceCreated}
      />
    </div>
  );
}
