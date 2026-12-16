import java.util.*;

class Solution {
    public boolean solve(int n, int[][] edges) {
        if (edges.length != n - 1) return false;
        int[] parent = new int[n], size = new int[n];
        for (int i = 0; i < n; i++) { parent[i] = i; size[i] = 1; }
        for (int[] e : edges) {
            int ru = e[0]; while (parent[ru] != ru) ru = parent[ru];
            int rv = e[1]; while (parent[rv] != rv) rv = parent[rv];
            if (ru == rv) return false;
            if (size[ru] < size[rv]) { int t = ru; ru = rv; rv = t; }
            parent[rv] = ru;
            size[ru] += size[rv];
        }
        return true;
    }
}
