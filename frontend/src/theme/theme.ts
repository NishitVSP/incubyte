import { createTheme } from '@mui/material/styles';

export type ThemeMode = 'light' | 'dark';

/**
 * Builds the EventDesk MUI theme with strict 2-4px corner radii and zero drop shadows.
 */
export function createAppTheme(mode: ThemeMode) {
  const isLight = mode === 'light';
  const borderColor = isLight ? '#D8D3C8' : '#2E2D29';
  const primaryMain = isLight ? '#C84B31' : '#E06348';

  return createTheme({
    palette: {
      mode,
      primary: {
        main: primaryMain,
        contrastText: '#FFFFFF'
      },
      secondary: {
        main: isLight ? '#2C3531' : '#9AA59F'
      },
      success: {
        main: isLight ? '#1E6B47' : '#3FA474'
      },
      warning: {
        main: isLight ? '#A66A15' : '#D99B38'
      },
      error: {
        main: isLight ? '#9E2A2B' : '#E05A5B'
      },
      background: {
        default: isLight ? '#F7F5F0' : '#121211',
        paper: isLight ? '#FFFFFF' : '#1A1A18'
      },
      text: {
        primary: isLight ? '#141413' : '#F2EFE9',
        secondary: isLight ? '#5C5A54' : '#A8A399'
      },
      divider: borderColor
    },
    shape: {
      borderRadius: 3
    },
    typography: {
      fontFamily: '"IBM Plex Sans", system-ui, sans-serif',
      h1: { fontFamily: '"Newsreader", Georgia, serif', fontWeight: 600, letterSpacing: '-0.02em' },
      h2: {
        fontFamily: '"Newsreader", Georgia, serif',
        fontWeight: 600,
        letterSpacing: '-0.015em'
      },
      h3: { fontFamily: '"Newsreader", Georgia, serif', fontWeight: 500, letterSpacing: '-0.01em' },
      h4: { fontFamily: '"Newsreader", Georgia, serif', fontWeight: 500 },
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
            letterSpacing: '0.03em',
            textTransform: 'uppercase'
          }
        }
      }
    }
  });
}
