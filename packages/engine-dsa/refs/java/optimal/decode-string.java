import java.util.*;

class Solution {
    public String solve(String s) {
        Deque<Integer> counts = new ArrayDeque<>();
        Deque<String> parts = new ArrayDeque<>();
        String cur = "";
        int k = 0;
        for (char c : s.toCharArray()) {
            if (c >= '0' && c <= '9') k = k * 10 + (c - '0');
            else if (c == '[') { counts.push(k); parts.push(cur); cur = ""; k = 0; }
            else if (c == ']') cur = parts.pop() + cur.repeat(counts.pop());
            else cur += c;
        }
        return cur;
    }
}
