import java.util.*;

class Solution {
    public String solve(String N) {
        int dot = N.indexOf('.');
        String whole = dot == -1 ? N : N.substring(0, dot);
        String frac = dot == -1 ? "" : N.substring(dot + 1);
        String kept = whole + (frac + "000").substring(0, 3);
        List<Integer> digits = new ArrayList<>();
        for (int j = 0; j < kept.length(); j++) digits.add(kept.charAt(j) - '0');
        int third = digits.remove(digits.size() - 1);
        int i = digits.size() - 1;
        int carry = third >= 5 ? 1 : 0;
        while (carry == 1 && i >= 0) {
            if (digits.get(i) == 9) {
                digits.set(i, 0);
                i = i - 1;
            } else {
                digits.set(i, digits.get(i) + 1);
                carry = 0;
            }
        }
        if (carry == 1) digits.add(0, 1);
        int k = digits.size() - 2;
        StringBuilder printed = new StringBuilder();
        for (int j = 0; j < k; j++) printed.append(digits.get(j));
        printed.append('.');
        for (int j = k; j < digits.size(); j++) printed.append(digits.get(j));
        return printed.toString();
    }
}
