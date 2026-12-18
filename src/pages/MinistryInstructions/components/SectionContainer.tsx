import React, { useRef, ReactNode } from 'react';
import { Box, Container, Typography } from '@mui/material';
import { motion, useInView } from 'framer-motion';

export type DividerType = 'wave' | 'brush' | 'curve' | 'arrow' | 'none';

interface SectionContainerProps {
    id?: string;
    title: string;
    subtitle?: string;
    gradient: string;
    children: ReactNode;
    fullWidth?: boolean;
    topDivider?: DividerType;
    bottomDivider?: DividerType;
    dividerColor?: string;
    topDividerColor?: string;
    bottomDividerColor?: string;
    zIndex?: number;
}


const SectionContainer: React.FC<SectionContainerProps & { zIndex?: number }> = ({
    id,
    title,
    subtitle,
    gradient,
    children,
    bottomDivider = 'none',
    zIndex = 1
}) => {
    const ref = useRef(null);
    const isInView = useInView(ref, { amount: 0.1, once: false });

    return (
        <Box
            id={id}
            ref={ref}
            sx={{
                position: 'relative',
                pb: { xs: 22, md: 15 },
                pt: { xs: 5, md: 5 },
                background: gradient,
                width: '100%',
                zIndex: zIndex,
                display: 'flex',
                alignItems: 'center',
                flexDirection: 'column',
                clipPath: bottomDivider === 'curve' ? 'url(#wave-clip)' : 'none',
                mb: bottomDivider === 'curve' ? -15 : 0, // Negative margin to overlap the wave
                '&::after': {
                    content: '""',
                    position: 'absolute',
                    inset: 0,
                    background: 'radial-gradient(circle at center, transparent 0%, rgba(0,0,0,0.1) 100%)',
                    pointerEvents: 'none',
                    zIndex: 0
                }
            }}
        >
            <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                >
                    <Typography
                        variant="h2"
                        fontWeight="900"
                        sx={{
                            color: 'white',
                            mb: subtitle ? 3 : 8,
                            textAlign: 'center',
                            textShadow: '0 10px 40px rgba(0,0,0,0.1)',
                            fontSize: { xs: '1.5rem', sm: '2.5rem', md: '4rem', lg: '5.2rem' },
                            letterSpacing: '-0.04em',
                            lineHeight: 1.1,
                            fontFamily: '"Outfit", sans-serif'
                        }}
                    >
                        {title}
                    </Typography>
                    {subtitle && (
                        <Typography
                            variant="h5"
                            sx={{
                                color: 'rgba(255,255,255,0.95)',
                                mb: 14,
                                textAlign: 'center',
                                fontWeight: 300,
                                maxWidth: 900,
                                mx: 'auto',
                                fontSize: { xs: '0.85rem', sm: '1rem', md: '1.4rem', lg: '1.6rem' },
                                letterSpacing: '0.02em',
                                lineHeight: 1.4,
                                textShadow: '0 4px 20px rgba(0,0,0,0.2)'
                            }}
                        >
                            {subtitle}
                        </Typography>
                    )}
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 40 }}
                    animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
                    transition={{ duration: 1, delay: 0.3, ease: "easeOut" }}
                >
                    {children}
                </motion.div>
            </Container>

            {/* Reusable SVG ClipPath for the wave */}
            <svg width="0" height="0" style={{ position: 'absolute' }}>
                <defs>
                    <clipPath id="wave-clip" clipPathUnits="objectBoundingBox">
                        <path d="M0,0 L1,0 L1,0.85 C0.8,0.95 0.6,0.85 0.4,1 C0.2,0.95 0,0.88 0,0.9 Z" />
                    </clipPath>
                </defs>
            </svg>
        </Box>
    );
};

export default SectionContainer;
