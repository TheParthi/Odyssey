import java.util.*;

class Solution {
    public String solve(String time) {
        TreeSet<Character> set = new TreeSet<>();
        for (char ch : time.toCharArray()) if (ch != ':') set.add(ch);
        char[] t = time.toCharArray();
        char lowest = set.first();
        for (int pos : new int[] { 4, 3, 1, 0 }) {
            char limit = pos == 0 ? '2' : pos == 1 ? (t[0] == '2' ? '3' : '9') : pos == 3 ? '5' : '9';
            Character next = set.higher(t[pos]);
            if (next != null && next <= limit) { t[pos] = next; return new String(t); }
            t[pos] = lowest;
        }
        return new String(t);
    }
}
