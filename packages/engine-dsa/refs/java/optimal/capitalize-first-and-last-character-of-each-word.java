import java.util.*;

class Solution {
    public String solve(String s) {
        char[] a = s.toCharArray();
        for (int i = 0; i < a.length; i++) {
            boolean starts = i == 0 || s.charAt(i - 1) == ' ';
            boolean ends = i == a.length - 1 || s.charAt(i + 1) == ' ';
            if (a[i] != ' ' && (starts || ends)) a[i] = Character.toUpperCase(a[i]);
        }
        return new String(a);
    }
}
