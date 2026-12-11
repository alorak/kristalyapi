# Browser Rietveld P0
Fixed-structure weighted whole-profile fit, not full refinement. Existing JS
powder model provides raw intensities. Worker fits nonnegative scale and constant
background with weights 1/max(1,y_obs); approximate counting weights. Rwp and Rp
are percentages. No Rexp, uncertainty, quantitative phase fractions or acceptance
claims. Fit uses a snapshot and never changes the crystal.

## P1: real CrysFML08 port (not yet implemented)
Upstream https://code.ill.fr/scientific-software/CrysFML2008
Toolchain https://github.com/r-wasm/flang-wasm or Emscripten-forge Flang.
Pin upstream/toolchain revisions and audit license/additional use notices,
including WASM relinking and source obligations before distribution.
Compile minimal cell/symmetry/reflection modules with ISO_C_BINDING wrappers
and matching wasm32 Fortran runtime. Initially single-threaded (no COOP/COEP).
Define integrated intensities, multiplicity, LP, Friedel pairs and ADP conventions.
Compare native/WASM/JS for Si, NaCl and noncubic fixtures. Adapter tests use mocks
only; do not advertise or precache a missing WASM artifact.
P2: bounded nonlinear least squares, cell, zero shift, U/V/W, eta, structural
parameters with recomputed reflections. P3: multiphase, ZMV fractions,
constraints, covariance, FullProf/GSAS-II reference validation.
No runtime backend; Pages deploys only after merged PR.
