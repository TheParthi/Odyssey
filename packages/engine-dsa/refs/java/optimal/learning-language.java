import java.util.*;

class Solution {
    int[] parent;

    int find(int x) {
        while (parent[x] != x) { parent[x] = parent[parent[x]]; x = parent[x]; }
        return x;
    }

    public int solve(int n, int m, int[][] languages) {
        parent = new int[m + 1];
        for (int i = 0; i <= m; i++) parent[i] = i;
        int silent = 0;
        boolean[] used = new boolean[m + 1];
        for (int[] known : languages) {
            if (known.length == 0) { silent++; continue; }
            for (int lang : known) { used[lang] = true; parent[find(lang)] = find(known[0]); }
        }
        Set<Integer> roots = new HashSet<>();
        for (int l = 0; l <= m; l++) if (used[l]) roots.add(find(l));
        if (roots.isEmpty()) return n;
        return silent + roots.size() - 1;
    }
}
