import java.util.*;

class Solution {
    char[] letters; int[] left; char[] out; int n;
    boolean fill(int pos) {
        if (pos == n) return true;
        for (int t = 0; t < letters.length; t++) {
            if (left[t] == 0) continue;
            if (pos * 2 >= n && letters[t] == out[n - 1 - pos]) continue;
            left[t]--;
            out[pos] = letters[t];
            if (fill(pos + 1)) return true;
            left[t]++;
        }
        return false;
    }
    public String solve(String s) {
        TreeMap<Character, Integer> cnt = new TreeMap<>();
        for (char c : s.toCharArray()) cnt.merge(c, 1, Integer::sum);
        letters = new char[cnt.size()]; left = new int[cnt.size()];
        int i = 0;
        for (Map.Entry<Character, Integer> e : cnt.entrySet()) { letters[i] = e.getKey(); left[i] = e.getValue(); i++; }
        n = s.length(); out = new char[n];
        return fill(0) ? new String(out) : "-1";
    }
}
