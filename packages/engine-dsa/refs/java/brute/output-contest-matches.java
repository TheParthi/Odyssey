import java.util.*;

class Solution {
    public String solve(int n) {
        Deque<String> teams = new ArrayDeque<>();
        for (int t = 1; t <= n; t++) teams.addLast(String.valueOf(t));
        while (teams.size() > 1) {
            Deque<String> next = new ArrayDeque<>();
            while (!teams.isEmpty()) {
                String strong = teams.pollFirst(), weak = teams.pollLast();
                next.addLast("(" + strong + "," + weak + ")");
            }
            teams = next;
        }
        return teams.peekFirst();
    }
}
