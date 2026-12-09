// Last-resort screen: a rendering error must never lock the student out of their own data.
// Offers export of what is stored (as-is) and a local erase, then a restart.
import React from 'react';
import { View, Platform } from 'react-native';
import { Card, Eyebrow, Title, Body, Muted, Button, Notice } from './design/components';
import { load, save } from './storage';
import { initial } from '../../../packages/learning-engine/guided-rescue.mjs';
import { shareExport } from './data/exportFile';

export default class ErrorBoundary extends React.Component {
  constructor(p) { super(p); this.state = { failed: false, msg: '' }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() {}
  async exportRaw() {
    try { const raw = await load(); await shareExport('bac-express-donnees-brutes.json', JSON.stringify({ format: 'bac-express-raw', exportedAt: new Date().toISOString(), data: raw }, null, 2)); this.setState({ msg: 'Export prêt.' }); }
    catch { this.setState({ msg: 'Export impossible.' }); }
  }
  async erase() {
    const go = async () => { try { await save(initial()); if (Platform.OS === 'web') globalThis.location?.reload(); else this.setState({ failed: false, msg: '' }); } catch { this.setState({ msg: 'Effacement impossible.' }); } };
    if (Platform.OS === 'web') { if (globalThis.confirm('Effacer les données locales ? Exporte-les d’abord si tu veux les garder.')) go(); } else go();
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return <View style={{ flex: 1, padding: 20, justifyContent: 'center' }}><Card>
      <Eyebrow>Problème d’affichage</Eyebrow>
      <Title>Tes données sont intactes.</Title>
      <Body>Une donnée enregistrée sur cet appareil n’a pas pu être lue. Tu peux l’exporter telle quelle, puis repartir de zéro.</Body>
      <Button title="Exporter mes données" variant="primary" onPress={() => this.exportRaw()} />
      <Button title="Effacer les données locales" variant="danger" onPress={() => this.erase()} />
      <Button title="Réessayer" onPress={() => this.setState({ failed: false, msg: '' })} />
      {!!this.state.msg && <Notice>{this.state.msg}</Notice>}
      <Muted>Rien n’est envoyé : tout reste sur cet appareil.</Muted>
    </Card></View>;
  }
}
