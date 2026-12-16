class Solution {
    public int solve(int year, int month) {
        int days = 31;
        for (int m = 2; m <= month; m++) {
            if (m == 8) days = 31;
            else days = days == 31 ? 30 : 31;
        }
        if (month != 2) return days;
        boolean leap = false;
        if (year % 4 == 0) leap = true;
        if (year % 100 == 0) leap = false;
        if (year % 400 == 0) leap = true;
        return leap ? 29 : 28;
    }
}
