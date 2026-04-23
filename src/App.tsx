import { useMemo, useState, type ChangeEvent } from "react";
import { Upload, Users, UserMinus, UserCheck, Search, AlertCircle, Download } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

function normalizeUsername(name: unknown): string {
  return String(name || "")
    .trim()
    .replace(/^@+/, "")
    .toLowerCase();
}

function uniqueSorted(arr: unknown[]): string[] {
  return [...new Set(arr.filter(Boolean).map(normalizeUsername))].sort((a, b) => a.localeCompare(b));
}

function extractUsernamesDeep(input: unknown): string[] {
  const found: string[] = [];

  function walk(node: unknown) {
    if (node === null || node === undefined) return;

    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }

    if (typeof node !== "object") return;

    if (Array.isArray((node as Record<string, unknown>).string_list_data)) {
      for (const item of (node as Record<string, unknown>).string_list_data as Array<Record<string, unknown> | null>) {
        if (item && typeof item.value === "string") {
          found.push(item.value);
        }
      }
    }

    for (const value of Object.values(node as Record<string, unknown>)) {
      walk(value);
    }
  }

  walk(input);
  return uniqueSorted(found);
}

async function readJsonFile(file: File): Promise<unknown> {
  const text = await file.text();
  return JSON.parse(text);
}

function diff(a: string[], b: string[]): string[] {
  const bSet = new Set(b);
  return a.filter((x) => !bSet.has(x));
}

function intersect(a: string[], b: string[]): string[] {
  const bSet = new Set(b);
  return a.filter((x) => bSet.has(x));
}

interface DownloadButtonProps {
  filename: string;
  rows: string[];
}

function DownloadButton({ filename, rows }: DownloadButtonProps) {
  const handleDownload = () => {
    const blob = new Blob([rows.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Button variant="outline" size="sm" onClick={handleDownload} className="gap-2 rounded-2xl">
      <Download className="h-4 w-4" /> 내보내기
    </Button>
  );
}

interface FilePickerProps {
  label: string;
  description: string;
  onLoad: (value: { fileName: string; usernames: string[] }) => void;
  count: number;
  accent?: string;
}

function FilePicker({ label, description, onLoad, count, accent = "bg-slate-100" }: FilePickerProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setError("");
    try {
      const json = await readJsonFile(file);
      const usernames = extractUsernamesDeep(json);
      if (!usernames.length) {
        throw new Error("사용자명을 찾지 못했어요. 인스타그램 내보내기 JSON 파일인지 확인해 주세요.");
      }
      onLoad({ fileName: file.name, usernames });
    } catch (err) {
      const error = err instanceof Error ? err : new Error("파일을 읽는 중 오류가 발생했어요.");
      setError(error.message || "파일을 읽는 중 오류가 발생했어요.");
    } finally {
      setLoading(false);
      e.target.value = "";
    }
  };

  return (
    <Card className="rounded-3xl shadow-sm border-0 bg-white/80 backdrop-blur">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <span className={`inline-block h-3 w-3 rounded-full ${accent}`} />
          {label}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <label className="flex cursor-pointer items-center justify-center gap-3 rounded-2xl border border-dashed p-5 text-sm hover:bg-slate-50 transition">
          <Upload className="h-4 w-4" />
          <span>{loading ? "불러오는 중..." : "JSON 파일 선택"}</span>
          <input type="file" accept=".json,application/json" className="hidden" onChange={handleChange} />
        </label>

        <div className="flex items-center justify-between text-sm text-slate-600">
          <span>불러온 계정 수</span>
          <Badge variant="secondary" className="rounded-xl">{count}명</Badge>
        </div>

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 flex gap-2">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface UserListProps {
  title: string;
  users: string[];
  emptyText: string;
  filename: string;
}

function UserList({ title, users, emptyText, filename }: UserListProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = normalizeUsername(query);
    if (!q) return users;
    return users.filter((u) => u.includes(q));
  }, [users, query]);

  return (
    <Card className="rounded-3xl border-0 shadow-sm bg-white/90">
      <CardHeader className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <CardTitle className="text-xl">{title}</CardTitle>
            <CardDescription>{users.length}명</CardDescription>
          </div>
          <DownloadButton filename={filename} rows={users} />
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="아이디 검색"
            className="pl-9 rounded-2xl"
          />
        </div>
      </CardHeader>
      <CardContent>
        {filtered.length ? (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((user) => (
              <div key={user} className="rounded-2xl border bg-slate-50 px-3 py-2 text-sm font-medium">
                @{user}
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-slate-500">
            {emptyText}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function App() {
  const [followersNow, setFollowersNow] = useState<{ fileName: string; usernames: string[] }>({ fileName: "", usernames: [] });
  const [followingNow, setFollowingNow] = useState<{ fileName: string; usernames: string[] }>({ fileName: "", usernames: [] });
  const [followersBefore, setFollowersBefore] = useState<{ fileName: string; usernames: string[] }>({ fileName: "", usernames: [] });

  const currentFollowers = followersNow.usernames;
  const currentFollowing = followingNow.usernames;
  const oldFollowers = followersBefore.usernames;

  const notFollowingBack = useMemo(() => diff(currentFollowing, currentFollowers), [currentFollowing, currentFollowers]);
  const iDontFollowBack = useMemo(() => diff(currentFollowers, currentFollowing), [currentFollowers, currentFollowing]);
  const mutuals = useMemo(() => intersect(currentFollowing, currentFollowers), [currentFollowing, currentFollowers]);
  const unfollowedMe = useMemo(() => diff(oldFollowers, currentFollowers), [oldFollowers, currentFollowers]);

  const readyForCurrentAnalysis = currentFollowers.length > 0 && currentFollowing.length > 0;
  const readyForUnfollowCheck = oldFollowers.length > 0 && currentFollowers.length > 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-white to-slate-200 p-6 md:p-10">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="grid gap-6 lg:grid-cols-[1.4fr_0.8fr]">
          <Card className="rounded-[2rem] border-0 shadow-sm bg-white/85 backdrop-blur">
            <CardHeader className="space-y-4">
              <div className="inline-flex w-fit items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-700">
                <Users className="h-4 w-4" /> 인스타 분석 웹앱
              </div>
              <div>
                <CardTitle className="text-3xl md:text-4xl font-bold tracking-tight">
                  누가 나를 언팔했는지, 누가 맞팔이 아닌지 한 번에 보기
                </CardTitle>
                <CardDescription className="mt-3 text-base leading-7 text-slate-600">
                  인스타그램 <span className="font-semibold">데이터 다운로드(JSON)</span> 파일을 넣으면,
                  <span className="font-semibold"> 내가 팔로우하지만 나를 안 보는 사람</span>,
                  <span className="font-semibold"> 나를 언팔한 사람</span>,
                  <span className="font-semibold"> 내가 맞팔 안 한 사람</span>을 정리해 줍니다.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-3">
              <div className="rounded-3xl bg-slate-50 p-5">
                <div className="text-sm text-slate-500">현재 팔로워</div>
                <div className="mt-2 text-3xl font-bold">{currentFollowers.length}</div>
                <div className="mt-1 text-xs text-slate-500 break-all">{followersNow.fileName || "파일 없음"}</div>
              </div>
              <div className="rounded-3xl bg-slate-50 p-5">
                <div className="text-sm text-slate-500">현재 팔로잉</div>
                <div className="mt-2 text-3xl font-bold">{currentFollowing.length}</div>
                <div className="mt-1 text-xs text-slate-500 break-all">{followingNow.fileName || "파일 없음"}</div>
              </div>
              <div className="rounded-3xl bg-slate-50 p-5">
                <div className="text-sm text-slate-500">이전 팔로워 스냅샷</div>
                <div className="mt-2 text-3xl font-bold">{oldFollowers.length}</div>
                <div className="mt-1 text-xs text-slate-500 break-all">{followersBefore.fileName || "선택 사항"}</div>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-[2rem] border-0 shadow-sm bg-slate-900 text-white overflow-hidden">
            <CardHeader className="space-y-4 px-6 py-6">
              <CardTitle className="text-2xl">사용 방법</CardTitle>
              <CardDescription className="text-slate-300 leading-6 break-words">
                <div>1) 인스타그램에서 데이터 다운로드 신청</div>
                <div>2) 압축 해제 후 JSON 파일 찾기</div>
                <div>3) 아래에 파일 업로드</div>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm leading-7 text-slate-200 px-6 pb-6">
              <div className="rounded-2xl bg-white/10 p-4">
                보통 필요한 파일은 <span className="font-semibold">followers_1.json</span>, <span className="font-semibold">following.json</span> 입니다.
              </div>
              <div className="rounded-2xl bg-white/10 p-4">
                <span className="font-semibold">누가 나를 언팔했는지</span> 보려면 예전의 followers JSON도 하나 더 넣어야 정확히 비교할 수 있어요.
              </div>
              <div className="rounded-2xl bg-white/10 p-4">
                이 앱은 브라우저 안에서만 계산하고, 서버 업로드 없이 동작하도록 구성했습니다.
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <FilePicker
            label="현재 팔로워 파일"
            description="예: followers_1.json"
            onLoad={setFollowersNow}
            count={currentFollowers.length}
            accent="bg-emerald-400"
          />
          <FilePicker
            label="현재 팔로잉 파일"
            description="예: following.json"
            onLoad={setFollowingNow}
            count={currentFollowing.length}
            accent="bg-sky-400"
          />
          <FilePicker
            label="이전 팔로워 파일"
            description="언팔한 사람 찾을 때만 선택"
            onLoad={setFollowersBefore}
            count={oldFollowers.length}
            accent="bg-rose-400"
          />
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <Card className="rounded-3xl border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 text-slate-500"><UserMinus className="h-4 w-4" /> 나를 안 보는 사람</div>
              <div className="mt-3 text-3xl font-bold">{readyForCurrentAnalysis ? notFollowingBack.length : "-"}</div>
            </CardContent>
          </Card>
          <Card className="rounded-3xl border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 text-slate-500"><UserCheck className="h-4 w-4" /> 맞팔</div>
              <div className="mt-3 text-3xl font-bold">{readyForCurrentAnalysis ? mutuals.length : "-"}</div>
            </CardContent>
          </Card>
          <Card className="rounded-3xl border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 text-slate-500"><Users className="h-4 w-4" /> 내가 안 보는 사람</div>
              <div className="mt-3 text-3xl font-bold">{readyForCurrentAnalysis ? iDontFollowBack.length : "-"}</div>
            </CardContent>
          </Card>
          <Card className="rounded-3xl border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 text-slate-500"><AlertCircle className="h-4 w-4" /> 언팔한 사람</div>
              <div className="mt-3 text-3xl font-bold">{readyForUnfollowCheck ? unfollowedMe.length : "-"}</div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="not-following-back" className="space-y-4">
          <TabsList className="flex h-auto w-full flex-wrap justify-start gap-2 rounded-2xl bg-transparent p-0">
            <TabsTrigger value="not-following-back" className="rounded-2xl border bg-white px-4 py-2 data-[state=active]:bg-slate-900 data-[state=active]:text-white">나를 안 보는 사람</TabsTrigger>
            <TabsTrigger value="mutuals" className="rounded-2xl border bg-white px-4 py-2 data-[state=active]:bg-slate-900 data-[state=active]:text-white">맞팔</TabsTrigger>
            <TabsTrigger value="i-dont-follow-back" className="rounded-2xl border bg-white px-4 py-2 data-[state=active]:bg-slate-900 data-[state=active]:text-white">내가 안 보는 사람</TabsTrigger>
            <TabsTrigger value="unfollowed" className="rounded-2xl border bg-white px-4 py-2 data-[state=active]:bg-slate-900 data-[state=active]:text-white">언팔한 사람</TabsTrigger>
          </TabsList>

          <TabsContent value="not-following-back">
            <UserList
              title="내가 팔로우하지만 나를 팔로우하지 않는 계정"
              users={readyForCurrentAnalysis ? notFollowingBack : []}
              emptyText="현재 팔로워 파일과 현재 팔로잉 파일을 넣어 주세요."
              filename="not_following_back.txt"
            />
          </TabsContent>

          <TabsContent value="mutuals">
            <UserList
              title="맞팔 계정"
              users={readyForCurrentAnalysis ? mutuals : []}
              emptyText="현재 팔로워 파일과 현재 팔로잉 파일을 넣어 주세요."
              filename="mutuals.txt"
            />
          </TabsContent>

          <TabsContent value="i-dont-follow-back">
            <UserList
              title="나를 팔로우하지만 내가 팔로우하지 않는 계정"
              users={readyForCurrentAnalysis ? iDontFollowBack : []}
              emptyText="현재 팔로워 파일과 현재 팔로잉 파일을 넣어 주세요."
              filename="i_dont_follow_back.txt"
            />
          </TabsContent>

          <TabsContent value="unfollowed">
            <UserList
              title="예전에는 팔로우했는데 지금은 아닌 계정"
              users={readyForUnfollowCheck ? unfollowedMe : []}
              emptyText="현재 팔로워 파일 + 예전 팔로워 파일을 넣어야 비교할 수 있어요."
              filename="unfollowed_me.txt"
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
