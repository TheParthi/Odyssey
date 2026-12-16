import java.util.*;

class Solution {
    public int[] solve(int[] rooms, int[] groups) {
        int n = rooms.length, size = 1;
        while (size < n) size *= 2;
        int[] tree = new int[2 * size];
        for (int i = 0; i < n; i++) tree[size + i] = rooms[i];
        for (int v = size - 1; v >= 1; v--) tree[v] = Math.max(tree[2 * v], tree[2 * v + 1]);
        int[] out = new int[groups.length];
        for (int k = 0; k < groups.length; k++) {
            int g = groups[k];
            if (tree[1] < g) { out[k] = 0; continue; }
            int v = 1;
            while (v < size) v = tree[2 * v] >= g ? 2 * v : 2 * v + 1;
            out[k] = v - size + 1;
            tree[v] -= g;
            for (v >>= 1; v >= 1; v >>= 1) tree[v] = Math.max(tree[2 * v], tree[2 * v + 1]);
        }
        return out;
    }
}
