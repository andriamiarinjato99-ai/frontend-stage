import { useEffect, useState } from "react";
import { getClients } from "../services/clients";

function Clients() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getClients()
      .then(data => setClients(data))
      .catch(error => console.error(error))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Chargement...</p>;

  return (
    <div>
      <h1>Liste des clients</h1>

      {clients.map(client => (
        <p key={client.id}>
          {client.nom}
        </p>
      ))}
    </div>
  );
}

export default Clients;