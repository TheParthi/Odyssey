import java.util.*;

class Solution {
    public String solve(String s) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if ((ch >= 'A' && ch <= 'Z') || (ch >= 'a' && ch <= 'z')) sb.append(ch);
        }
        char[] a = sb.toString().toCharArray();
        for (int i = 0; i < a.length; i++) {
            int m = i;
            for (int j = i + 1; j < a.length; j++) {
                if (a[j] < a[m]) m = j;
            }
            char t = a[i];
            a[i] = a[m];
            a[m] = t;
        }
        return new String(a);
    }
}
