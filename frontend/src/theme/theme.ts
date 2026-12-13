import { createTheme } from '@mui/material/styles';

export type ThemeMode = 'light' | 'dark';

/**
 * Builds the black-and-pink EventDesk MUI theme with strict 2-4px corner radii and sans/mono typography.
 */
export function createAppTheme(mode: ThemeMode) {
  const isLight = mode === 'light';
  const borderColor = isLight ? '#E2D5DC' : '#2D2629';
  const primaryMain = isLight ? '#E11D74' : '#FF2E86';

  return createTheme({
    palette: {
      mode,
      primary: {
        main: primaryMain,
        contrastText: '#FFFFFF'
      },
      secondary: {
        main: isLight ? '#3B3036' : '#F6F4F5'
      },
      success: {
        main: isLight ? '#15803D' : '#34D399'
      },
      warning: {
        main: isLight ? '#B45309' : '#FBBF24'
      },
      error: {
        main: isLight ? '#BE123C' : '#FB7185'
      },
      background: {
        default: isLight ? '#FAF7F8' : '#0D0C0D',
        paper: isLight ? '#FFFFFF' : '#151314'
      },
      text: {
        primary: isLight ? '#141113' : '#F6F4F5',
        secondary: isLight ? '#655A60' : '#9E9499'
      },
      divider: borderColor
    },
    shape: {
      borderRadius: 3
    },
    typography: {
      fontFamily: '"IBM Plex Sans", system-ui, sans-serif',
      h1: { fontWeight: 700, letterSpacing: '-0.025em' },
      h2: { fontWeight: 700, letterSpacing: '-0.02em' },
      h3: { fontWeight: 600, letterSpacing: '-0.02em' },
      h4: { fontWeight: 600, letterSpacing: '-0.015em' },
      h5: { fontWeight: 600, letterSpacing: '-0.01em' },
      h6: { fontWeight: 600 },
      button: { textTransform: 'none', fontWeight: 600 }
    },
    components: {
      MuiPaper: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: {
            borderRadius: 3,
            backgroundImage: 'none',
            border: `1px solid ${borderColor}`
          }
        }
      },
      MuiCard: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: {
            borderRadius: 3,
            border: `1px solid ${borderColor}`,
            boxShadow: 'none'
          }
        }
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: {
            borderRadius: 3,
            paddingLeft: 14,
            paddingRight: 14
          }
        }
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 3
          }
        }
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: 2,
            fontFamily: '"IBM Plex Mono", monospace',
            fontSize: '0.72rem',
            height: 24
          }
        }
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            borderRadius: 4
          }
        }
      },
      MuiAlert: {
        styleOverrides: {
          root: {
            borderRadius: 3,
            border: `1px solid ${borderColor}`
          }
        }
      },
      MuiTableCell: {
        styleOverrides: {
          head: {
            fontWeight: 600,
            fontSize: '0.75rem',
            letterSpacing: '0.04em',
            textTransform: 'uppercase'
          }
        }
      }
    }
  });
}
