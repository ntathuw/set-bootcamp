// Khung dung chung cho moi challenge, de file chuong chi con phan logic.
// - no: so thu tu challenge trong chuong (giu dung thu tu tren react.dev)
// - title: ten de bai (nguyen van tu react.dev)
// - why: 1-2 dong giai thich VI SAO lam nhu vay (khong phai mo ta lai de bai)
export default function Challenge({ no, title, why, children }) {
  return (
    <section className="challenge">
      <h3 className="challenge-title">
        <span className="no">{no}.</span> {title}
      </h3>
      <p className="why">{why}</p>
      {children}
    </section>
  );
}

// Khung nen dut net de phan biet "ket qua render" voi phan chu thich.
export function Demo({ label, children }) {
  return (
    <div className="demo">
      {label ? <p className="demo-label">{label}</p> : null}
      {children}
    </div>
  );
}
