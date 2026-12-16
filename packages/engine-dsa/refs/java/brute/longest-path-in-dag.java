import java.util.*;

class Solution {
    List<List<Integer>> adj = new ArrayList<>();
    int longestFrom(int node) {
        int best = 0;
        for (int next : adj.get(node)) best = Math.max(best, 1 + longestFrom(next));
        return best;
    }
    public int solve(int n, int[][] edges) {
        for (int i = 0; i <= n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) adj.get(e[0]).add(e[1]);
        int answer = 0;
        for (int s = 1; s <= n; s++) answer = Math.max(answer, longestFrom(s));
        return answer;
    }
}
