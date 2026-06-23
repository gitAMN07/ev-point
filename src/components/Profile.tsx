import { getTG } from "../lib/telegram";

export default function Profile() {
  const user = getTG()?.initDataUnsafe?.user;
  return (
    <div className="profile">
      {user ? (
        <>
          {user.photo_url && <img className="avatar" src={user.photo_url} alt="" />}
          <h3>{user.first_name} {user.last_name ?? ""}</h3>
          {user.username && <p className="hint">@{user.username}</p>}
        </>
      ) : (
        <>
          <div className="avatar avatar-mock">U</div>
          <h3>Демо-пользователь</h3>
          <p className="hint">Запущено вне Telegram — показаны тестовые данные</p>
        </>
      )}
      <div className="card">
        <p><b>Прототип evPoint.</b> Данные станций — моковые (18 станций по Казахстану).
        Карта на OpenStreetMap</p>
      </div>
    </div>
  );
}