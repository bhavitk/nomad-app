export const getNomadUrl = () => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('nomad_url') || 'http://localhost:4646';
  }
  return 'http://localhost:4646';
};

export const getConsulUrl = () => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('consul_url') || 'http://localhost:8500';
  }
  return 'http://localhost:8500';
};
