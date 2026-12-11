import { Link } from 'react-router-dom';
import { Logo } from '../components/ui';

const GROUP = { name: 'Group 2', course: 'CAK3EAB3 Distributed and Cloud Computing', class: 'IF-48-INT' };

// photo (opsional): taruh file di frontend/public/members/ lalu isi '/members/nama.jpg'.
// Kalau dikosongkan, yang tampil lingkaran berisi inisial.
const MEMBERS = [
  { name: 'Frederick Octo Ramadani', nim: '103012440019', github: 'https://github.com/ErickOcto', photo: '' },
  { name: 'Robbie Yudistira', nim: '103012400001', github: 'https://github.com/rbbieee', photo: '' },
  { name: 'M. Atallah Alimusa', nim: '103012440001', github: 'https://github.com/alimusa-int', photo: '' },
  { name: 'Rey Hashimotor', nim: '103012450001', github: 'https://github.com/Rey0614', photo: '' },
];

function initials(name) {
  return name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
}

export default function MembersPage() {
  return (
    <div className="members">
      <header className="members__head">
        <Logo />
        <Link to="/login" className="btn btn--outline btn--sm">Back to login</Link>
      </header>

      <main className="members__body">
        <h1>Meet the team</h1>
        <p className="muted">{GROUP.name} · {GROUP.course} · {GROUP.class}</p>

        <div className="members__grid">
          {MEMBERS.map((m) => (
            <article className="member-card" key={m.nim}>
              {m.photo ? (
                <img className="member-card__photo" src={m.photo} alt={m.name} />
              ) : (
                <div className="member-card__photo member-card__photo--initials" aria-hidden="true">{initials(m.name)}</div>
              )}
              <h3>{m.name}</h3>
              <span className="mono">{m.nim}</span>
              <a href={m.github} target="_blank" rel="noreferrer" className="small">GitHub</a>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}