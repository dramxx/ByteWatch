const { St, PanelMenu, Clutter } = imports.gi;

const UPDATE_INTERVAL_MS = 2000;
const BYTES_PER_MB = 1048576;

class NetworkMonitor {
  constructor() {
    this._indicator = null;
    this._timerId = null;
    this._baselineRx = 0;
    this._baselineTx = 0;
  }

  /**
   * Reads network statistics from /proc/net/dev
   * @returns {{rx: number, tx: number}} Total received and transmitted bytes
   */
  _readNetDev() {
    try {
      const file = imports.gi.Gio.File.new_for_path("/proc/net/dev");
      const [ok, contents] = file.load_contents(null);
      if (!ok) return { rx: 0, tx: 0 };
      const content = new TextDecoder().decode(contents);
      return this._parseNetDev(content);
    } catch (e) {
      return { rx: 0, tx: 0 };
    }
  }

  /**
   * Parses /proc/net/dev content to extract network statistics
   * @param {string} content - Raw content from /proc/net/dev
   * @returns {{rx: number, tx: number}} Parsed network statistics
   */
  _parseNetDev(content) {
    let totalRx = 0;
    let totalTx = 0;

    const lines = content.split("\n");
    for (const line of lines) {
      const match = line.match(/^\s*(\S+):\s*(\d+)\s+\d+\s+\d+\s+\d+\s+\d+\s+\d+\s+\d+\s+(\d+)/);
      if (match) {
        const iface = match[1];
        if (iface === "lo") continue;
        totalRx += parseInt(match[2], 10);
        totalTx += parseInt(match[3], 10);
      }
    }

    return { rx: totalRx, tx: totalTx };
  }

  /**
   * Formats bytes to megabytes for display
   * @param {number} bytes - Number of bytes
   * @returns {string} Formatted MB value
   */
  _formatBytes(bytes) {
    if (bytes <= 0) return "0";
    const mb = bytes / BYTES_PER_MB;
    if (mb < 10) return mb.toFixed(1);
    return Math.round(mb).toString();
  }

  /**
   * Updates the network usage display
   */
  _update() {
    const current = this._readNetDev();
    const rx = current.rx - this._baselineRx;
    const tx = current.tx - this._baselineTx;

    const rxStr = this._formatBytes(rx);
    const txStr = this._formatBytes(tx);

    this._indicator.label.text = `↓ ${rxStr} MB  ↑ ${txStr} MB`;
  }

  /**
   * Enables the extension and starts monitoring
   */
  enable() {
    const baseline = this._readNetDev();
    this._baselineRx = baseline.rx;
    this._baselineTx = baseline.tx;

    this._indicator = new PanelMenu.Button({
      reactive: false,
      can_focus: false,
    });

    this._indicator.label = new St.Label({
      text: "↓ 0 MB  ↑ 0 MB",
      y_align: Clutter.ActorAlign.CENTER,
      style_class: "net-monitor-label",
    });

    this._indicator.add_actor(this._indicator.label);
    this._indicator.remove_all_menus();

    Main.panel._rightBox.insert_child_at_index(this._indicator.container, 0);

    this._timerId = setInterval(() => this._update(), UPDATE_INTERVAL_MS);
    this._update();
  }

  /**
   * Disables the extension and cleans up resources
   */
  disable() {
    if (this._timerId) {
      clearInterval(this._timerId);
      this._timerId = null;
    }

    if (this._indicator) {
      this._indicator.destroy();
      this._indicator = null;
    }
  }
}

let _monitor = null;

function enable() {
  _monitor = new NetworkMonitor();
  _monitor.enable();
}

function disable() {
  if (_monitor) {
    _monitor.disable();
    _monitor = null;
  }
}
