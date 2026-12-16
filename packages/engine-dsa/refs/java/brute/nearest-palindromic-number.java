class Solution {
    private boolean isPal(String s) {
        return s.equals(new StringBuilder(s).reverse().toString());
    }

    public String solve(String n) {
        long value = Long.parseLong(n);
        long dist = 1;
        while (true) {
            String s = String.valueOf(value - dist);
            if (value - dist >= 0 && isPal(s)) return s;
            s = String.valueOf(value + dist);
            if (isPal(s)) return s;
            dist++;
        }
    }
}
