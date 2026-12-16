class Solution {
    public int solve(String expression) {
        String e = expression;
        while (e.indexOf('(') >= 0) {
            int open = e.lastIndexOf('(');
            int close = e.indexOf(')', open);
            String op = e.substring(open - 3, open);
            String[] parts = e.substring(open + 1, close).split(",");
            long a = Long.parseLong(parts[0]);
            long b = Long.parseLong(parts[1]);
            long v;
            if (op.equals("add")) v = a + b;
            else if (op.equals("sub")) v = a - b;
            else if (op.equals("mul")) v = a * b;
            else v = a / b;
            e = e.substring(0, open - 3) + v + e.substring(close + 1);
        }
        return (int) Long.parseLong(e);
    }
}
