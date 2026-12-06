// The short "rules" box shown above a maze quiz: one row per form, with when to use it.

export type QuizRule = { form: string; uses: string };

export default function QuizRules({ rules }: { rules: QuizRule[] }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'auto 1fr',
        gap: '4px 10px',
        alignItems: 'baseline',
        margin: '0 0 18px 0',
        padding: '10px 14px',
        borderRadius: '10px',
        background: 'linear-gradient(90deg, #e3f5fb 0%, #fdf3dc 100%)',
        border: '1px solid #b9e2ef',
        fontSize: '13px',
        color: '#2f4a55',
      }}
    >
      {rules.map((r) => (
        <div key={r.form} style={{ display: 'contents' }}>
          <strong style={{ color: '#0b6e8f', whiteSpace: 'nowrap' }}>{r.form}</strong>
          <span>{r.uses}</span>
        </div>
      ))}
    </div>
  );
}
