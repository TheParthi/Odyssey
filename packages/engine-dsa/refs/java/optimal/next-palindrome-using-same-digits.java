import java.util.*;

class Solution {
    public String solve(String num) {
        int n = num.length(), h = n / 2;
        char[] a = num.substring(0, h).toCharArray();
        int i = h - 2;
        while (i >= 0 && a[i] >= a[i + 1]) i--;
        if (i < 0) return "";
        int j = h - 1;
        while (a[j] <= a[i]) j--;
        char t = a[i]; a[i] = a[j]; a[j] = t;
        for (int lo = i + 1, hi = h - 1; lo < hi; lo++, hi--) { t = a[lo]; a[lo] = a[hi]; a[hi] = t; }
        String left = new String(a);
        String mid = n % 2 == 1 ? String.valueOf(num.charAt(h)) : "";
        return left + mid + new StringBuilder(left).reverse();
    }
}
