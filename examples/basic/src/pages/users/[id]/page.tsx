import { useParams } from "toy-navigation-router/react";

export default function UserDetail() {
  const params = useParams<{ id: string }>();

  return (
    <section className="detail-view">
      <p className="eyebrow">Dynamic segment</p>
      <h2>User Detail</h2>
      <dl className="details">
        <dt>ID</dt>
        <dd>{params.id}</dd>
      </dl>
    </section>
  );
}
