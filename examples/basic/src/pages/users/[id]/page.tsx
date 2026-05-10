import { useParams } from "toy-navigate-router/react";

export default function UserDetail() {
  const params = useParams<{ id: string }>();

  return (
    <>
      <h2>User Detail</h2>
      <dl className="details">
        <dt>ID</dt>
        <dd>{params.id}</dd>
      </dl>
    </>
  );
}
