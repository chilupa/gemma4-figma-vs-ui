"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from "react";
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import AppBar from "@mui/material/AppBar";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Container from "@mui/material/Container";
import Divider from "@mui/material/Divider";
import Fade from "@mui/material/Fade";
import FormControl from "@mui/material/FormControl";
import IconButton from "@mui/material/IconButton";
import InputLabel from "@mui/material/InputLabel";
import LinearProgress from "@mui/material/LinearProgress";
import Link from "@mui/material/Link";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import type { SelectChangeEvent } from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Toolbar from "@mui/material/Toolbar";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { alpha, useTheme } from "@mui/material/styles";

import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import CompareOutlinedIcon from "@mui/icons-material/CompareOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import FilterAltOutlinedIcon from "@mui/icons-material/FilterAltOutlined";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import TipsAndUpdatesOutlinedIcon from "@mui/icons-material/TipsAndUpdatesOutlined";

import type { AnalyzeResponse, Mismatch, MismatchCategory } from "@/lib/schema";
import { MISMATCH_CATEGORY_VALUES } from "@/lib/schema";

type ApiErrorBody = { error?: string; rawPreview?: string };

const severities = ["low", "medium", "high"] as const;
type Severity = (typeof severities)[number];

const severityColor: Record<Severity, "info" | "warning" | "error"> = {
  low: "info",
  medium: "warning",
  high: "error",
};

const severityLabel: Record<Severity, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

const ACCEPT = "image/png,image/jpeg,image/webp";
const ACCEPT_LIST = new Set(["image/png", "image/jpeg", "image/webp"]);

function prettyBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function prettyCategory(c: string): string {
  return c.replace(/_/g, " ");
}

type UploadCardProps = {
  step: 1 | 2;
  title: string;
  hint: string;
  file: File | null;
  previewUrl: string | null;
  onPick: (file: File | null) => void;
};

function UploadCard({
  step,
  title,
  hint,
  file,
  previewUrl,
  onPick,
}: UploadCardProps) {
  const theme = useTheme();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFile = useCallback(
    (f: File | null) => {
      if (!f) {
        onPick(null);
        return;
      }
      if (!ACCEPT_LIST.has(f.type)) return;
      onPick(f);
    },
    [onPick],
  );

  const onDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDragOver(false);
      const f = e.dataTransfer.files?.[0] ?? null;
      handleFile(f);
    },
    [handleFile],
  );

  return (
    <Card
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        transition: "border-color 120ms ease, box-shadow 120ms ease",
        borderColor: dragOver ? theme.palette.primary.main : undefined,
        boxShadow: dragOver
          ? `0 0 0 3px ${alpha(theme.palette.primary.main, 0.12)}`
          : undefined,
      }}
    >
      <CardContent
        sx={{
          display: "flex",
          flexDirection: "column",
          gap: 2,
          flexGrow: 1,
        }}
      >
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
          <Avatar
            sx={{
              bgcolor: alpha(theme.palette.primary.main, 0.08),
              color: theme.palette.primary.main,
              width: 28,
              height: 28,
              fontSize: 14,
              fontWeight: 700,
            }}
          >
            {step}
          </Avatar>
          <Typography variant="subtitle1">{title}</Typography>
        </Stack>

        <Box
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          sx={{
            cursor: "pointer",
            border: "1.5px dashed",
            borderColor: dragOver
              ? theme.palette.primary.main
              : alpha(theme.palette.text.primary, 0.18),
            borderRadius: 2,
            bgcolor: dragOver
              ? alpha(theme.palette.primary.main, 0.04)
              : alpha(theme.palette.text.primary, 0.015),
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            px: 2,
            py: 3,
            gap: 0.5,
            transition: "all 120ms ease",
            "&:hover": {
              bgcolor: alpha(theme.palette.primary.main, 0.04),
              borderColor: theme.palette.primary.main,
            },
          }}
        >
          <CloudUploadOutlinedIcon
            sx={{ color: "text.secondary", fontSize: 28 }}
          />
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            Drop an image here, or click to choose
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {hint}
          </Typography>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT}
            hidden
            onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
          />
        </Box>

        {file ? (
          <Stack
            direction="row"
            spacing={1}
            sx={{
              alignItems: "center",
              p: 1,
              pl: 1.25,
              borderRadius: 2,
              bgcolor: alpha(theme.palette.text.primary, 0.04),
            }}
          >
            <ImageOutlinedIcon sx={{ color: "text.secondary", fontSize: 18 }} />
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography
                variant="body2"
                noWrap
                sx={{ fontWeight: 600 }}
                title={file.name}
              >
                {file.name}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {prettyBytes(file.size)}
              </Typography>
            </Box>
            <Tooltip title="Remove">
              <IconButton
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  handleFile(null);
                  if (inputRef.current) inputRef.current.value = "";
                }}
                aria-label="Remove file"
              >
                <DeleteOutlineOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        ) : null}

        {previewUrl ? (
          <Box
            sx={{
              borderRadius: 2,
              overflow: "hidden",
              border: "1px solid",
              borderColor: "divider",
              bgcolor: alpha(theme.palette.text.primary, 0.02),
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              minHeight: 160,
              maxHeight: 240,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt={`${title} preview`}
              style={{
                maxHeight: 240,
                maxWidth: "100%",
                objectFit: "contain",
                display: "block",
              }}
            />
          </Box>
        ) : null}
      </CardContent>
    </Card>
  );
}

export default function Home() {
  const theme = useTheme();
  const [reference, setReference] = useState<File | null>(null);
  const [implementation, setImplementation] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rawPreview, setRawPreview] = useState<string | null>(null);
  const [data, setData] = useState<AnalyzeResponse | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<
    MismatchCategory | "all"
  >("all");
  const [severityFilter, setSeverityFilter] = useState<Severity | "all">("all");

  const refUrl = useMemo(() => {
    if (!reference) return null;
    return URL.createObjectURL(reference);
  }, [reference]);

  const implUrl = useMemo(() => {
    if (!implementation) return null;
    return URL.createObjectURL(implementation);
  }, [implementation]);

  useEffect(() => {
    return () => {
      if (refUrl) URL.revokeObjectURL(refUrl);
    };
  }, [refUrl]);

  useEffect(() => {
    return () => {
      if (implUrl) URL.revokeObjectURL(implUrl);
    };
  }, [implUrl]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<MismatchCategory, number>();
    if (!data) return counts;
    for (const m of data.mismatches) {
      counts.set(m.category, (counts.get(m.category) ?? 0) + 1);
    }
    return counts;
  }, [data]);

  const severityCounts = useMemo(() => {
    const counts: Record<Severity, number> = { low: 0, medium: 0, high: 0 };
    if (!data) return counts;
    for (const m of data.mismatches) counts[m.severity] += 1;
    return counts;
  }, [data]);

  const availableCategories = useMemo(
    () =>
      MISMATCH_CATEGORY_VALUES.filter((c) => (categoryCounts.get(c) ?? 0) > 0),
    [categoryCounts],
  );

  const effectiveCategoryFilter: MismatchCategory | "all" =
    categoryFilter === "all" || (categoryCounts.get(categoryFilter) ?? 0) > 0
      ? categoryFilter
      : "all";

  const filtered = useMemo(() => {
    if (!data) return [];
    return data.mismatches.filter((m) => {
      if (
        effectiveCategoryFilter !== "all" &&
        m.category !== effectiveCategoryFilter
      )
        return false;
      if (severityFilter !== "all" && m.severity !== severityFilter)
        return false;
      return true;
    });
  }, [data, effectiveCategoryFilter, severityFilter]);

  const runAnalyze = useCallback(async () => {
    setError(null);
    setRawPreview(null);
    setData(null);
    setCategoryFilter("all");
    setSeverityFilter("all");
    if (!reference || !implementation) {
      setError(
        "Pick both images first: Figma export, then the live screenshot.",
      );
      return;
    }
    setLoading(true);
    try {
      const fd = new FormData();
      fd.set("reference", reference);
      fd.set("implementation", implementation);
      const res = await fetch("/api/analyze", { method: "POST", body: fd });
      const body = (await res.json()) as AnalyzeResponse & ApiErrorBody;
      if (!res.ok) {
        setError(body.error || `Something went wrong (${res.status}).`);
        if (body.rawPreview) setRawPreview(body.rawPreview);
        return;
      }
      if (!Array.isArray(body.mismatches)) {
        setError("Unexpected response from server.");
        return;
      }
      setData({ mismatches: body.mismatches });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network hiccup. Try again?");
    } finally {
      setLoading(false);
    }
  }, [reference, implementation]);

  const canRun = !!reference && !!implementation && !loading;
  const hasResult = !!data;

  const handleCategoryChange = (event: SelectChangeEvent<string>) => {
    setCategoryFilter(event.target.value as MismatchCategory | "all");
  };

  const handleSeverityChange = (
    _event: React.MouseEvent<HTMLElement>,
    value: Severity | "all" | null,
  ) => {
    if (value === null) return;
    setSeverityFilter(value);
  };

  return (
    <Box sx={{ minHeight: "100dvh", bgcolor: "background.default" }}>
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          color: "common.white",
          backgroundImage: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, #1e293b 60%, #312e81 100%)`,
          borderBottom: "1px solid",
          borderColor: alpha("#ffffff", 0.08),
        }}
      >
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ minHeight: 60, gap: 1.5 }}>
            <Avatar
              variant="rounded"
              sx={{
                bgcolor: alpha("#ffffff", 0.14),
                color: "common.white",
                width: 32,
                height: 32,
              }}
            >
              <CompareOutlinedIcon fontSize="small" />
            </Avatar>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography
                variant="subtitle1"
                sx={{ lineHeight: 1.1, color: "common.white" }}
              >
                Figma vs build
              </Typography>
              <Typography
                variant="caption"
                sx={{ color: alpha("#ffffff", 0.7) }}
              >
                Visual QA powered by Gemma 4
              </Typography>
            </Box>
            <Chip
              size="small"
              variant="outlined"
              label="Gemma 4 · OpenRouter"
              sx={{
                display: { xs: "none", sm: "inline-flex" },
                color: "common.white",
                borderColor: alpha("#ffffff", 0.35),
                "& .MuiChip-label": { color: "common.white" },
              }}
            />
          </Toolbar>
        </Container>
        {loading ? <LinearProgress color="secondary" /> : null}
      </AppBar>

      <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
        <Stack spacing={4}>
          <Box>
            <Typography variant="h4" gutterBottom>
              Compare your Figma frame to what shipped
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Drop in your Figma export and a screenshot of the live UI. Gemma 4
              reads both images and lists mismatches across spacing, type,
              color, and more.
            </Typography>

            <Alert
              icon={<TipsAndUpdatesOutlinedIcon fontSize="inherit" />}
              severity="info"
              variant="outlined"
              sx={{ mt: 2.5 }}
            >
              <AlertTitle sx={{ fontWeight: 600, mb: 0.5 }}>
                Tips for fewer false alarms
              </AlertTitle>
              <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                <li>Match zoom level between the export and the screenshot.</li>
                <li>
                  Watch for light vs dark mode. That can look like a mismatch
                  when it isn&apos;t.
                </li>
                <li>Crop to the same region when possible.</li>
              </Box>
            </Alert>
          </Box>

          <Box
            sx={{
              display: "grid",
              gap: 3,
              gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
            }}
          >
            <UploadCard
              step={1}
              title="Figma export (reference)"
              hint="PNG, JPEG, or WebP · up to ~6 MB"
              file={reference}
              previewUrl={refUrl}
              onPick={setReference}
            />
            <UploadCard
              step={2}
              title="Live UI screenshot"
              hint="Capture the same viewport when you can"
              file={implementation}
              previewUrl={implUrl}
              onPick={setImplementation}
            />
          </Box>

          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            sx={{ alignItems: { xs: "stretch", sm: "center" } }}
          >
            <Button
              variant="contained"
              size="large"
              onClick={() => void runAnalyze()}
              disabled={!canRun}
              startIcon={
                loading ? (
                  <CircularProgress
                    size={18}
                    thickness={5}
                    sx={{ color: "inherit" }}
                  />
                ) : hasResult ? (
                  <ReplayRoundedIcon />
                ) : (
                  <PlayArrowRoundedIcon />
                )
              }
              sx={{ minWidth: 180 }}
            >
              {loading
                ? "Running check…"
                : hasResult
                  ? "Run again"
                  : "Run check"}
            </Button>
            <Typography variant="body2" color="text.secondary">
              {!reference || !implementation
                ? "Choose both images to enable the check."
                : loading
                  ? "This usually takes 20 to 60 seconds for the 31B vision model."
                  : "Ready when you are."}
            </Typography>
          </Stack>

          {error ? (
            <Alert
              severity="error"
              variant="outlined"
              sx={{ alignItems: "flex-start" }}
            >
              <AlertTitle>Something went wrong</AlertTitle>
              <Typography variant="body2" sx={{ mb: rawPreview ? 1.5 : 0 }}>
                {error}
              </Typography>
              {rawPreview ? (
                <Box
                  component="pre"
                  sx={{
                    m: 0,
                    p: 1.25,
                    maxHeight: 200,
                    overflow: "auto",
                    fontSize: 12,
                    borderRadius: 1,
                    bgcolor: alpha(theme.palette.text.primary, 0.06),
                    color: "text.primary",
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {rawPreview}
                </Box>
              ) : null}
            </Alert>
          ) : null}

          {data ? (
            <Fade in>
              <Card>
                <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                  <Stack
                    direction={{ xs: "column", md: "row" }}
                    spacing={2}
                    sx={{
                      alignItems: { xs: "stretch", md: "center" },
                      justifyContent: "space-between",
                    }}
                  >
                    <Stack
                      direction="row"
                      spacing={1.5}
                      useFlexGap
                      sx={{ alignItems: "center", flexWrap: "wrap" }}
                    >
                      <FilterAltOutlinedIcon color="action" />
                      <Typography variant="subtitle1">Mismatches</Typography>
                      <Chip
                        size="small"
                        label={`${filtered.length} of ${data.mismatches.length}`}
                      />
                      {severityCounts.high > 0 ? (
                        <Chip
                          size="small"
                          color="error"
                          variant="outlined"
                          label={`${severityCounts.high} high`}
                        />
                      ) : null}
                      {severityCounts.medium > 0 ? (
                        <Chip
                          size="small"
                          color="warning"
                          variant="outlined"
                          label={`${severityCounts.medium} medium`}
                        />
                      ) : null}
                      {severityCounts.low > 0 ? (
                        <Chip
                          size="small"
                          color="info"
                          variant="outlined"
                          label={`${severityCounts.low} low`}
                        />
                      ) : null}
                    </Stack>

                    <Stack
                      direction="row"
                      spacing={1.5}
                      useFlexGap
                      sx={{ alignItems: "center", flexWrap: "wrap" }}
                    >
                      <FormControl size="small" sx={{ minWidth: 180 }}>
                        <InputLabel id="cat-label">Category</InputLabel>
                        <Select
                          labelId="cat-label"
                          label="Category"
                          value={effectiveCategoryFilter}
                          onChange={handleCategoryChange}
                          disabled={availableCategories.length === 0}
                        >
                          <MenuItem value="all">
                            All ({data.mismatches.length})
                          </MenuItem>
                          {availableCategories.map((c) => (
                            <MenuItem key={c} value={c}>
                              {prettyCategory(c)} ({categoryCounts.get(c) ?? 0})
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                      <ToggleButtonGroup
                        size="small"
                        exclusive
                        value={severityFilter}
                        onChange={handleSeverityChange}
                        aria-label="Severity filter"
                      >
                        <ToggleButton value="all" aria-label="All severities">
                          All
                        </ToggleButton>
                        {severities.map((s) => (
                          <ToggleButton key={s} value={s} aria-label={s}>
                            {severityLabel[s]}
                          </ToggleButton>
                        ))}
                      </ToggleButtonGroup>
                    </Stack>
                  </Stack>

                  <Divider sx={{ my: 2.5 }} />

                  {filtered.length === 0 ? (
                    <Box sx={{ py: 3, textAlign: "center" }}>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ mb: 1 }}
                      >
                        {data.mismatches.length === 0
                          ? "No mismatches reported. Either it is a clean match, or the images were too different to compare."
                          : "Nothing matches those filters."}
                      </Typography>
                      {data.mismatches.length > 0 ? (
                        <Link
                          component="button"
                          type="button"
                          variant="body2"
                          underline="hover"
                          onClick={() => {
                            setCategoryFilter("all");
                            setSeverityFilter("all");
                          }}
                        >
                          Clear filters
                        </Link>
                      ) : null}
                    </Box>
                  ) : (
                    <Stack spacing={1.5}>
                      {filtered.map((m: Mismatch, i: number) => (
                        <MismatchRow key={`${m.summary}-${i}`} m={m} />
                      ))}
                    </Stack>
                  )}
                </CardContent>
              </Card>
            </Fade>
          ) : null}

          <Box sx={{ pt: 1, pb: 2 }}>
            <Typography variant="caption" color="text.secondary">
              Built with Next.js · MUI · Gemma 4 on OpenRouter
            </Typography>
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}

function MismatchRow({ m }: { m: Mismatch }) {
  const theme = useTheme();
  const color = severityColor[m.severity];
  const accent = theme.palette[color].main;

  return (
    <Box
      sx={{
        position: "relative",
        p: 2,
        pl: 2.5,
        borderRadius: 2,
        border: "1px solid",
        borderColor: "divider",
        bgcolor: "background.paper",
        overflow: "hidden",
        boxShadow: `inset 4px 0 0 0 ${accent}`,
        transition: "background-color 120ms ease, box-shadow 120ms ease",
        "&:hover": {
          bgcolor: alpha(theme.palette.text.primary, 0.02),
          boxShadow: `inset 5px 0 0 0 ${accent}`,
        },
      }}
    >
      <Stack
        direction="row"
        spacing={1}
        useFlexGap
        sx={{ alignItems: "center", flexWrap: "wrap", mb: 0.75 }}
      >
        <Chip
          size="small"
          color={color}
          label={severityLabel[m.severity]}
          sx={{ height: 22 }}
        />
        <Chip
          size="small"
          variant="outlined"
          label={prettyCategory(m.category)}
          sx={{ height: 22 }}
        />
      </Stack>
      <Typography variant="body1" sx={{ fontWeight: 600 }}>
        {m.summary}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
        {m.detail}
      </Typography>
      {m.suggestedFix ? (
        <Box
          sx={{
            mt: 1.25,
            p: 1.25,
            borderRadius: 1.5,
            bgcolor: alpha(accent, 0.06),
            border: "1px solid",
            borderColor: alpha(accent, 0.25),
          }}
        >
          <Typography
            variant="caption"
            sx={{
              fontWeight: 700,
              color: accent,
              textTransform: "uppercase",
              letterSpacing: 0.4,
            }}
          >
            Fix idea
          </Typography>
          <Typography variant="body2" sx={{ mt: 0.25 }}>
            {m.suggestedFix}
          </Typography>
        </Box>
      ) : null}
    </Box>
  );
}
