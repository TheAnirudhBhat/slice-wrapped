// A crash in the recap must never blank the app (his note, 10 Dec: "the app should never crash"). Safe catches an error in
// what it wraps and draws `fallback` instead. The whole recap is wrapped (RecapGame): on an error it shows a quiet page with
// close and try again. Its decorative parts are wrapped too (the colour bends ground in PackGame): those just go, and the
// plain ground under them shows.
import React from 'react';

export default class Safe extends React.Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { if (import.meta.env.DEV) console.error('recap: caught', error); }
  render() {
    if (!this.state.failed) return this.props.children;
    const { fallback = null } = this.props;
    return typeof fallback === 'function' ? fallback(() => this.setState({ failed: false })) : fallback;
  }
}
