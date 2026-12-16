import java.util.*;

class Solution {
    public int[] solve(int[] values) {
        int n = values.length;
        if (n == 0) return new int[0];
        int[] next = new int[n];
        for (int i = 0; i < n; i++) next[i] = i + 1 < n ? i + 1 : -1;
        List<Integer> nodes = new ArrayList<>();
        for (int p = 0; p != -1; p = next[p]) nodes.add(p);
        int i = 0, j = nodes.size() - 1;
        while (i < j) {
            next[nodes.get(i)] = nodes.get(j);
            i++;
            if (i == j) break;
            next[nodes.get(j)] = nodes.get(i);
            j--;
        }
        next[nodes.get(i)] = -1;
        int[] out = new int[n];
        int k = 0;
        for (int q = 0; q != -1; q = next[q]) out[k++] = values[q];
        return out;
    }
}
