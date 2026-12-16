import java.util.*;

class Solution {
    private long flat(List<Object> part) {
        List<Long> terms = new ArrayList<>();
        terms.add((Long) part.get(0));
        for (int j = 1; j < part.size(); j += 2) {
            char op = (Character) part.get(j);
            long x = (Long) part.get(j + 1);
            int last = terms.size() - 1;
            if (op == '*') terms.set(last, terms.get(last) * x);
            else if (op == '/') terms.set(last, terms.get(last) / x);
            else if (op == '+') terms.add(x);
            else terms.add(-x);
        }
        long sum = 0;
        for (long term : terms) sum += term;
        return sum;
    }

    public int solve(String s) {
        List<Object> t = new ArrayList<>();
        for (int i = 0; i < s.length(); ) {
            char c = s.charAt(i);
            if (Character.isDigit(c)) {
                long v = 0;
                while (i < s.length() && Character.isDigit(s.charAt(i))) v = v * 10 + (s.charAt(i++) - '0');
                t.add(v);
                continue;
            }
            if ("+-*/()".indexOf(c) >= 0) t.add(c);
            i++;
        }
        while (t.contains('(')) {
            int close = t.indexOf(')');
            int open = close;
            while (!t.get(open).equals('(')) open--;
            long inner = flat(new ArrayList<>(t.subList(open + 1, close)));
            List<Object> next = new ArrayList<>(t.subList(0, open));
            next.add(inner);
            next.addAll(t.subList(close + 1, t.size()));
            t = next;
        }
        return (int) flat(t);
    }
}
