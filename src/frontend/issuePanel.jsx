import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Button,
  Inline,
  List,
  ListItem,
  Lozenge,
  SectionMessage,
  Spinner,
  Stack,
  Strong,
  Text,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const VERDICT_STYLE = {
  PASS: { appearance: 'success', label: 'Pass' },
  FLAG: { appearance: 'removed', label: 'Flagged' },
  NEEDS_HUMAN: { appearance: 'moved', label: 'Needs human' },
};

const RULE_HEADING = {
  FLAG: 'Rules violated',
  NEEDS_HUMAN: 'Rules needing a human decision',
};

function VerdictBadge({ verdict }) {
  const style = VERDICT_STYLE[verdict] || { appearance: 'default', label: 'Not checked' };
  return <Lozenge appearance={style.appearance} isBold>{style.label}</Lozenge>;
}

function CheckResult({ check }) {
  const lozenge = check.passed === true
    ? <Lozenge appearance="success">✓ Pass</Lozenge>
    : check.passed === false
      ? <Lozenge appearance="removed">✗ Fail</Lozenge>
      : <Lozenge appearance="default">Skipped</Lozenge>;
  return (
    <Inline space="space.100" alignBlock="start">
      {lozenge}
      <Text>
        <Strong>[{check.ruleId}] {check.name}</Strong> · {check.detail}
      </Text>
    </Inline>
  );
}

function VerdictDetails({ verdict }) {
  return (
    <Stack space="space.100">
      {verdict.rules.length > 0 && (
        <Stack space="space.050">
          <Text><Strong>{RULE_HEADING[verdict.verdict] || 'Rules'}</Strong></Text>
          <List type="unordered">
            {verdict.rules.map((rule) => (
              <ListItem key={rule.id}>
                <Strong>[{rule.id}]</Strong>{rule.text ? ` ${rule.text}` : ''}
              </ListItem>
            ))}
          </List>
        </Stack>
      )}
      {verdict.explanation && (
        <Text><Strong>Why: </Strong>{verdict.explanation}</Text>
      )}
      <Text size="small" color="color.text.subtlest">
        {[
          verdict.checkedAtText ? `Checked ${verdict.checkedAtText}` : null,
          verdict.guidelineVersion != null ? `guideline v${verdict.guidelineVersion}` : null,
        ].filter(Boolean).join(' · ')}
      </Text>
    </Stack>
  );
}

function App() {
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [checks, setChecks] = useState(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    invoke('getPanelData')
      .then((res) => (res?.error ? setLoadError(res.error) : setData(res)))
      .catch((err) => setLoadError(err?.message || 'Could not load GuidelineGuard data.'));
  }, []);

  const runChecks = async () => {
    setChecking(true);
    try {
      setChecks(await invoke('runQuickChecks'));
    } catch (err) {
      setChecks({ error: err?.message || 'Quick checks failed.' });
    } finally {
      setChecking(false);
    }
  };

  if (loadError) {
    return (
      <SectionMessage appearance="error" title="GuidelineGuard could not load">
        <Text>{loadError}</Text>
      </SectionMessage>
    );
  }

  if (!data) return <Spinner size="medium" label="Loading GuidelineGuard verdict" />;

  if (!data.configured) {
    return (
      <SectionMessage appearance="information" title="Set up GuidelineGuard">
        <Text>GuidelineGuard needs a guideline page before it can check tasks.</Text>
        <Text>{data.setupHint}</Text>
      </SectionMessage>
    );
  }

  if (!data.inProject) {
    return (
      <SectionMessage appearance="information">
        <Text>GuidelineGuard checks annotation tasks in the {data.projectKey} project.</Text>
      </SectionMessage>
    );
  }

  const verdict = data.verdict;
  return (
    <Stack space="space.200">
      <Inline space="space.100" alignBlock="center">
        <VerdictBadge verdict={verdict?.verdict} />
        {verdict?.confidence && (
          <Text size="small" color="color.text.subtle">Confidence: {verdict.confidence}</Text>
        )}
      </Inline>

      {verdict
        ? <VerdictDetails verdict={verdict} />
        : <Text>No GuidelineGuard verdict yet for {data.issueKey}.</Text>}

      {data.warning && (
        <SectionMessage appearance="warning">
          <Text>{data.warning}</Text>
        </SectionMessage>
      )}

      <Stack space="space.100">
        <Inline>
          <Button appearance="primary" onClick={runChecks} isDisabled={checking}>
            {checking ? 'Running checks…' : 'Run quick checks'}
          </Button>
        </Inline>
        {checking && <Spinner size="small" label="Running quick checks" />}
        {checks?.error && (
          <SectionMessage appearance="error">
            <Text>{checks.error}</Text>
          </SectionMessage>
        )}
        {checks?.checks && (
          <Stack space="space.075">
            {checks.checks.map((check) => <CheckResult key={check.ruleId} check={check} />)}
            {checks.checks.length === 0 && <Text>No quick checks match rules on the guideline page.</Text>}
          </Stack>
        )}
      </Stack>

      <Text size="small" color="color.text.subtlest">
        Quick checks cover format rules only. For a full review, ask GuidelineGuard in Rovo chat.
      </Text>
    </Stack>
  );
}

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
