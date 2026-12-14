export default function KnowledgeView() {
  return (
    <div className="w-full h-full overflow-y-auto p-8" style={{ background: 'var(--bg-main)' }}>
      <div className="max-w-6xl mx-auto">
        <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>📚 Knowledge Base</h1>
        <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>Business model and schema</p>
        <div className="p-6 rounded-xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)' }}>
          <div className="text-center py-12">
            <div className="text-4xl mb-3">📚</div>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>No knowledge base configured yet</p>
          </div>
        </div>
      </div>
    </div>
  );
}
