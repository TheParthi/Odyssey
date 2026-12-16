import java.util.*;

class Solution {
    private int[] parent;

    private int find(int x) {
        while (parent[x] != x) x = parent[x];
        return x;
    }

    public int solve(int[] categories) {
        int n = categories.length;
        parent = new int[n];
        for (int i = 0; i < n; i++) parent[i] = i;
        for (int i = 0; i < n; i++)
            for (int j = i + 1; j < n; j++)
                if (categories[i] == categories[j]) parent[find(j)] = find(i);
        int count = 0;
        for (int i = 0; i < n; i++) if (parent[i] == i) count++;
        return count;
    }
}
