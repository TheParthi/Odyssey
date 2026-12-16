import java.util.*;

class Solution {
    public int solve(int[][] adj) {
        int n = adj.length;
        int[][] reach = new int[n][];
        for (int i = 0; i < n; i++) reach[i] = adj[i].clone();
        for (int k = 0; k < n; k++)
            for (int i = 0; i < n; i++)
                for (int j = 0; j < n; j++)
                    if (reach[i][k] == 1 && reach[k][j] == 1) reach[i][j] = 1;
        int provinces = 0;
        for (int i = 0; i < n; i++) {
            boolean first = true;
            for (int j = 0; j < i; j++) if (reach[i][j] == 1) first = false;
            if (first) provinces++;
        }
        return provinces;
    }
}
