import java.util.*;

class Solution {
    public int solve(String a, String b) {
        int copies = (b.length() + a.length() - 1) / a.length();
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < copies; i++) sb.append(a);
        if (find(sb.toString(), b)) return copies;
        if (find(sb.append(a).toString(), b)) return copies + 1;
        return -1;
    }
    boolean find(String t, String p) {
        int m = p.length();
        int[] pi = new int[m];
        for (int i = 1; i < m; i++) { int k = pi[i - 1]; while (k > 0 && p.charAt(i) != p.charAt(k)) k = pi[k - 1]; if (p.charAt(i) == p.charAt(k)) k++; pi[i] = k; }
        int k = 0;
        for (int i = 0; i < t.length(); i++) {
            while (k > 0 && t.charAt(i) != p.charAt(k)) k = pi[k - 1];
            if (t.charAt(i) == p.charAt(k)) k++;
            if (k == m) return true;
        }
        return false;
    }
}
