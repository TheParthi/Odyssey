import java.util.*;

class SubNode {
    Map<Character, SubNode> next = new HashMap<>();
}

class Solution {
    public int solve(String s) {
        SubNode root = new SubNode();
        int count = 1;
        for (int i = 0; i < s.length(); i++) {
            SubNode node = root;
            for (int j = i; j < s.length(); j++) {
                char ch = s.charAt(j);
                SubNode nx = node.next.get(ch);
                if (nx == null) {
                    nx = new SubNode();
                    node.next.put(ch, nx);
                    count++;
                }
                node = nx;
            }
        }
        return count;
    }
}
