const $ = (id) => document.getElementById(id);
const VERDICTS = { likely: "Likely counts", check: "Check first", no: "Doesn't count" };
const STATUSES = { saved: "Saved", applied: "Applied", interview: "Interview", offer: "Offer", rejected: "Rejected" };

async function api(method, path, body) {
  const res = await fetch(path, {
    method,
    headers: { "content-type": "application/json" },
    body: body && JSON.stringify(body),
  });
  if (res.status === 204) return null;
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

function say(text, isError = false) {
  $("message").textContent = text;
  $("message").classList.toggle("error", isError);
}

/** Runs a change, shows the result, and redraws the page. */
async function run(change, doneText) {
  try {
    await change();
    await refresh();
    say(doneText);
    return true;
  } catch (error) {
    say(error.message, true);
    return false;
  }
}

// Text is always set with textContent, so a job title can never run as HTML.
function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function jobRow(job) {
  const row = el("li");
  const name = `${job.title}, ${job.company}`;
  const title = el("h3");
  if (job.link) {
    const link = el("a", name);
    link.href = job.link;
    link.rel = "noreferrer";
    title.append(link);
  } else title.textContent = name;

  const teer = job.teer === null ? "TEER not known" : `TEER ${job.teer}`;
  const verdict = el("p");
  verdict.append(el("span", `${VERDICTS[job.check.verdict]}. `, `verdict ${job.check.verdict}`), job.check.reasons.join(" "));

  const status = el("select");
  status.setAttribute("aria-label", `Status of ${name}`);
  for (const [value, label] of Object.entries(STATUSES)) status.add(new Option(label, value, false, value === job.status));
  status.onchange = async () => {
    const ok = await run(() => api("PATCH", `/api/jobs/${job.id}`, { status: status.value }), "Status saved.");
    if (!ok) status.value = job.status;
  };

  const remove = el("button", "Delete", "plain");
  remove.setAttribute("aria-label", `Delete ${name}`);
  remove.onclick = () => {
    if (confirm(`Delete ${name}?`)) run(() => api("DELETE", `/api/jobs/${job.id}`), "Job deleted.");
  };

  const actions = el("div", "", "actions");
  actions.append(status, remove);
  row.append(title, el("p", `${job.province}, ${teer}`, "quiet"), verdict, actions);
  return row;
}

async function refresh() {
  const { jobs, progress } = await api("GET", "/api/summary");
  $("counted").textContent = progress.countedHours.toLocaleString("en-CA");
  $("needed").textContent = progress.hoursNeeded.toLocaleString("en-CA");
  $("bar").value = progress.percent;
  $("not-counted").textContent = progress.notCountedHours
    ? `${progress.notCountedHours.toLocaleString("en-CA")} logged hours don't count.`
    : "";
  $("empty").hidden = jobs.length > 0;
  $("jobs").replaceChildren(...jobs.map(jobRow).reverse());

  const select = $("week-form").elements.jobId;
  const chosen = select.value;
  select.replaceChildren(...jobs.map((job) => new Option(`${job.title}, ${job.company}`, job.id)));
  if (jobs.some((job) => job.id === chosen)) select.value = chosen;
  $("week-form").querySelector("button").disabled = jobs.length === 0;
}

/** Stops a double click from sending the same form twice. */
function onSubmit(form, send) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("button");
    button.disabled = true;
    await send(form.elements);
    button.disabled = false;
  });
}

onSubmit($("job-form"), async (f) => {
  const job = {
    company: f.company.value, title: f.title.value, province: f.province.value,
    teer: f.teer.value === "" ? null : Number(f.teer.value),
    workType: f.workType.value, status: f.status.value, link: f.link.value,
    citizensOrPrOnly: f.citizensOrPrOnly.checked,
  };
  if (await run(() => api("POST", "/api/jobs", job), "Job added.")) $("job-form").reset();
});

onSubmit($("week-form"), async (f) => {
  const week = {
    jobId: f.jobId.value, weekOf: f.weekOf.value, hours: Number(f.hours.value),
    fullTimeStudent: f.fullTimeStudent.checked,
  };
  if (await run(() => api("POST", "/api/weeks", week), "Week logged.")) f.hours.value = "";
});

refresh().catch((error) => say(error.message, true));
