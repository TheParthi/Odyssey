import java.util.*;

class Solution {
    public int[] solve(int n, int m, int[] group, int[][] beforeItems) {
        int G = m + n;
        int[] gid = new int[n];
        for (int i = 0; i < n; i++) gid[i] = group[i] == -1 ? m + i : group[i];
        int[] itemIn = new int[n], groupIn = new int[G], size = new int[G];
        List<List<Integer>> itemOut = new ArrayList<>(), groupOut = new ArrayList<>(), members = new ArrayList<>();
        for (int i = 0; i < n; i++) itemOut.add(new ArrayList<>());
        for (int i = 0; i < G; i++) { groupOut.add(new ArrayList<>()); members.add(new ArrayList<>()); }
        for (int v = 0; v < n; v++) for (int u : beforeItems[v]) {
            if (gid[u] == gid[v]) { itemOut.get(u).add(v); itemIn[v]++; }
            else { groupOut.get(gid[u]).add(gid[v]); groupIn[gid[v]]++; }
        }
        long[] key = new long[G];
        Arrays.fill(key, Long.MAX_VALUE);
        for (int v = 0; v < n; v++) {
            size[gid[v]]++;
            members.get(gid[v]).add(v);
            if (itemIn[v] == 0) key[gid[v]] = Math.min(key[gid[v]], v);
        }
        PriorityQueue<Integer> readyG = new PriorityQueue<>((x, y) -> key[x] != key[y] ? Long.compare(key[x], key[y]) : Integer.compare(x, y));
        for (int x = 0; x < G; x++) if (size[x] > 0 && groupIn[x] == 0) readyG.add(x);
        int[] order = new int[n];
        int len = 0;
        while (!readyG.isEmpty()) {
            int g = readyG.poll();
            PriorityQueue<Integer> ready = new PriorityQueue<>();
            for (int i : members.get(g)) if (itemIn[i] == 0) ready.add(i);
            int done = 0;
            while (!ready.isEmpty()) {
                int v = ready.poll();
                order[len++] = v;
                done++;
                for (int w : itemOut.get(v)) if (--itemIn[w] == 0) ready.add(w);
            }
            if (done < size[g]) return new int[0];
            for (int h : groupOut.get(g)) if (--groupIn[h] == 0) readyG.add(h);
        }
        return len == n ? order : new int[0];
    }
}
