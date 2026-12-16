import java.util.*;

class Solution {
    public int solve(int n, int m, int[][] languages) {
        boolean[] visited = new boolean[n];
        int groups = 0, silent = 0;
        for (int start = 0; start < n; start++) {
            if (languages[start].length == 0) silent++;
            else if (!visited[start]) {
                groups++;
                visited[start] = true;
                ArrayDeque<Integer> stack = new ArrayDeque<>();
                stack.push(start);
                while (!stack.isEmpty()) {
                    int a = stack.pop();
                    for (int b = 0; b < n; b++) {
                        if (visited[b]) continue;
                        boolean share = false;
                        for (int x : languages[a]) for (int y : languages[b]) if (x == y) share = true;
                        if (share) { visited[b] = true; stack.push(b); }
                    }
                }
            }
        }
        if (groups == 0) return n;
        return silent + groups - 1;
    }
}
