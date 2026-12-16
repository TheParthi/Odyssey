import java.util.*;

class Solution {
    static class Node { Map<Character, Node> next = new HashMap<>(); long cost = -1; }

    public int solve(String target, String[] words, int[] costs) {
        Node root = new Node();
        for (int w = 0; w < words.length; w++) {
            Node node = root;
            for (char ch : words[w].toCharArray()) node = node.next.computeIfAbsent(ch, k -> new Node());
            if (node.cost == -1 || costs[w] < node.cost) node.cost = costs[w];
        }
        int n = target.length();
        long[] dp = new long[n + 1];
        Arrays.fill(dp, -1);
        dp[0] = 0;
        for (int i = 0; i < n; i++) {
            if (dp[i] == -1) continue;
            Node node = root;
            for (int j = i; j < n; j++) {
                node = node.next.get(target.charAt(j));
                if (node == null) break;
                if (node.cost != -1 && (dp[j + 1] == -1 || dp[i] + node.cost < dp[j + 1])) dp[j + 1] = dp[i] + node.cost;
            }
        }
        return (int) dp[n];
    }
}
