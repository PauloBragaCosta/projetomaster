export default function Loading() {
    return (
        <div
            style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                height: "100vh",
                background: "var(--bg-primary, #0a0a0a)",
            }}
        >
            <div className="loading-spinner" />
        </div>
    );
}
