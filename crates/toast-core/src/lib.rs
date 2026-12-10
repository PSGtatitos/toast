//! Platform-neutral domain layer for Toast Launcher.
//!
//! Keep operating-system integrations and desktop UI concerns outside this crate.

/// Distribution through which a Rocket League installation was found.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Distribution {
    Steam,
    Epic,
    Manual,
}

/// Runtime detected for a game installation.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Runtime {
    Native,
    ProtonOrWine,
    Unknown,
}

/// Whether an installation was found automatically or selected by the user.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DetectionConfidence {
    High,
    Medium,
    UserSelected,
}

/// Stable app-level identifier for one discovered game installation.
#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub struct InstallationId(pub String);

/// A discovered install. Paths stay as strings at the domain boundary so the
/// model does not assume a specific operating system path representation.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct GameInstallation {
    pub id: InstallationId,
    pub distribution: Distribution,
    pub root: String,
    pub runtime: Runtime,
    pub build_fingerprint: Option<String>,
    pub confidence: DetectionConfidence,
}

/// A user-owned preset document, independent of any game file changes.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Preset {
    pub id: String,
    pub name: String,
    pub schema_version: u32,
}

/// A Workshop item reference. It does not imply the item is downloaded or safe.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct WorkshopItemRef {
    pub published_file_id: String,
    pub source_url: String,
}
