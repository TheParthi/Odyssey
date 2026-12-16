/**
 * Every SQL problem with a working workspace, in curriculum order.
 *
 * The engine builds its closed list of problem datasets from this array: a caller can only ask
 * for a dataset a problem here defines, never name a schema of its own.
 */
import type { SqlProblemDef } from './model.js';
import { bigCountries } from './defs/big-countries.js';
import { earningMoreThanManager } from './defs/earning-more-than-manager.js';
import { emailDuplicates } from './defs/email-duplicates.js';
import { highestOrderCustomer } from './defs/highest-order-customer.js';
import { nonReferredCustomers } from './defs/non-referred-customers.js';
import { oddNonBoring } from './defs/odd-non-boring.js';
import { salariesOutsideRange } from './defs/salaries-outside-range.js';
import { uniqueSubjects } from './defs/unique-subjects.js';
import { largeClasses } from './defs/large-classes.js';
import { lowBonus } from './defs/low-bonus.js';
import { visitorsWithoutPurchase } from './defs/visitors-without-purchase.js';
import { studentsAndCourses } from './defs/students-and-courses.js';
import { topTravellers } from './defs/top-travellers.js';
import { warehouseVolume } from './defs/warehouse-volume.js';
import { searchQuality } from './defs/search-quality.js';
import { excludedCategories } from './defs/excluded-categories.js';
import { employeeDepartments } from './defs/employee-departments.js';
import { userCategoryPairs } from './defs/user-category-pairs.js';
import { orderCount } from './defs/order-count.js';
import { validTriangle } from './defs/valid-triangle.js';
import { festivalBonus } from './defs/festival-bonus.js';
import { confirmedSalaries } from './defs/confirmed-salaries.js';
import { profitable2021 } from './defs/profitable-2021.js';
import { salaryRaise } from './defs/salary-raise.js';
import { deprecatedSettings } from './defs/deprecated-settings.js';
import { firstLogin } from './defs/first-login.js';
import { projectExperience } from './defs/project-experience.js';
import { highReportManagers } from './defs/high-report-managers.js';
import { followerCount } from './defs/follower-count.js';
import { dailyLeads } from './defs/daily-leads.js';
import { workTime } from './defs/work-time.js';
import { actorDirectorDuos } from './defs/actor-director-duos.js';
import { callPairs } from './defs/call-pairs.js';
import { departmentTopSalary } from './defs/department-top-salary.js';
import { averageSellingPrice } from './defs/average-selling-price.js';
import { aAndBNotC } from './defs/a-and-b-not-c.js';
import { applesAndOranges } from './defs/apples-and-oranges.js';
import { immediateDelivery } from './defs/immediate-delivery.js';
import { immediateFirstOrders } from './defs/immediate-first-orders.js';
import { biggestSingleNumber } from './defs/biggest-single-number.js';
import { closestPoints } from './defs/closest-points.js';
import { contestParticipation } from './defs/contest-participation.js';
import { teamScores } from './defs/team-scores.js';
import { bankBalances } from './defs/bank-balances.js';
import { treeNodes } from './defs/tree-nodes.js';
import { swapSeats } from './defs/swap-seats.js';
import { employeeSalaries } from './defs/employee-salaries.js';
import { warmerDays } from './defs/warmer-days.js';
import { customerOrdersOverview } from './defs/customer-orders-overview.js';
import { suggestedPages } from './defs/suggested-pages.js';
import { freeSeatStreaks } from './defs/free-seat-streaks.js';
import { q1OnlyProducts } from './defs/q1-only-products.js';
import { missingSalaryRecords } from './defs/missing-salary-records.js';
import { uniqueIdLookup } from './defs/unique-id-lookup.js';
import { booleanExpressions } from './defs/boolean-expressions.js';
import { overlappingLogins } from './defs/overlapping-logins.js';
import { peopleAndAddresses } from './defs/people-and-addresses.js';
import { customersWithoutOrders } from './defs/customers-without-orders.js';
import { saleProductNames } from './defs/sale-product-names.js';
import { selfViewingAuthors } from './defs/self-viewing-authors.js';
import { greenProducts } from './defs/green-products.js';
import { longPosts } from './defs/long-posts.js';
import { richAccounts } from './defs/rich-accounts.js';
import { machineProcessTime } from './defs/machine-process-time.js';
import { managerReportStats } from './defs/manager-report-stats.js';
import { orphanedLowEarners } from './defs/orphaned-low-earners.js';
import { conditionCodes } from './defs/condition-codes.js';
import { oddIdBonus } from './defs/odd-id-bonus.js';
import { swapSexValues } from './defs/swap-sex-values.js';
import { dedupeEmails } from './defs/dedupe-emails.js';
import { rearrangeProducts } from './defs/rearrange-products.js';
import { latestLogin2020 } from './defs/latest-login-2020.js';
import { allProductBuyers } from './defs/all-product-buyers.js';
import { noRedOrders } from './defs/no-red-orders.js';
import { departmentTopThree } from './defs/department-top-three.js';
import { secondHighestSalary } from './defs/second-highest-salary.js';
import { nthHighestSalary } from './defs/nth-highest-salary.js';
import { rankScores } from './defs/rank-scores.js';
import { consecutiveNumbers } from './defs/consecutive-numbers.js';
import { tripsAndUsers } from './defs/trips-and-users.js';
import { nextDayReturn } from './defs/next-day-return.js';
import { investments2016 } from './defs/investments-2016.js';
import { stadiumBusyRuns } from './defs/stadium-busy-runs.js';
import { mostFriends } from './defs/most-friends.js';
import { firstYearSales } from './defs/first-year-sales.js';
import { dailyActiveUsers } from './defs/daily-active-users.js';
import { buyers2019 } from './defs/buyers-2019.js';
import { priceOnDate } from './defs/price-on-date.js';
import { monthlyRevenuePivot } from './defs/monthly-revenue-pivot.js';
import { monthlyTransactions } from './defs/monthly-transactions.js';
import { lastToBoard } from './defs/last-to-board.js';
import { sevenDayRevenue } from './defs/seven-day-revenue.js';
import { steadyHabits } from './defs/steady-habits.js';
import { februaryBulkProducts } from './defs/february-bulk-products.js';
import { topRaterAndFilm } from './defs/top-rater-and-film.js';
import { tradingGainLoss } from './defs/trading-gain-loss.js';
import { dailyProductList } from './defs/daily-product-list.js';
import { validMemberEmails } from './defs/valid-member-emails.js';
import { tidyNameCase } from './defs/tidy-name-case.js';
import { homeDepartment } from './defs/home-department.js';
import { salaryBands } from './defs/salary-bands.js';
import { confirmationRate } from './defs/confirmation-rate.js';
import { oddEvenDaily } from './defs/odd-even-daily.js';
import { titleCaseHyphens } from './defs/title-case-hyphens.js';
import { improvedStudents } from './defs/improved-students.js';
import { simpleDotcomEmails } from './defs/simple-dotcom-emails.js';
import { invalidIpv4LogCounts } from './defs/invalid-ipv4-log-counts.js';
import { serialNumberProducts } from './defs/serial-number-products.js';
import { dnaSampleFlags } from './defs/dna-sample-flags.js';
import { orgHierarchyBudgets } from './defs/org-hierarchy-budgets.js';
import { trialToPaidUsage } from './defs/trial-to-paid-usage.js';
import { coPurchaseProductPairs } from './defs/co-purchase-product-pairs.js';
import { categoryPairCustomers } from './defs/category-pair-customers.js';
import { seasonalTopCategory } from './defs/seasonal-top-category.js';
import { booksAllCopiesOut } from './defs/books-all-copies-out.js';
import { threeReviewClimbers } from './defs/three-review-climbers.js';
import { covidRecoveryDays } from './defs/covid-recovery-days.js';
import { fuelEfficiencyGain } from './defs/fuel-efficiency-gain.js';
import { goldenHourCustomers } from './defs/golden-hour-customers.js';
import { churnRiskSubscribers } from './defs/churn-risk-subscribers.js';
import { topPerformerCoursePairs } from './defs/top-performer-course-pairs.js';
import { highTokenPrompters } from './defs/high-token-prompters.js';
import { consistentReactors } from './defs/consistent-reactors.js';
import { headReportsThreeLevels } from './defs/head-reports-three-levels.js';
import { overbookedMeetingWeeks } from './defs/overbooked-meeting-weeks.js';
import { studySpiralCycles } from './defs/study-spiral-cycles.js';
import { storeInventoryImbalance } from './defs/store-inventory-imbalance.js';
import { polarizedBookRatings } from './defs/polarized-book-ratings.js';
import { loyalCustomerTransactions } from './defs/loyal-customer-transactions.js';
import { zombieAppSessions } from './defs/zombie-app-sessions.js';
import { recentThreeOrders } from './defs/recent-three-orders.js';
import { favouriteProductPerCustomer } from './defs/favourite-product-per-customer.js';
import { biggestVisitGap } from './defs/biggest-visit-gap.js';
import { dailyTopTransactions } from './defs/daily-top-transactions.js';
import { teamSizePerEmployee } from './defs/team-size-per-employee.js';
import { firstLoginDevice } from './defs/first-login-device.js';
import { kidsMoviesJune2020 } from './defs/kids-movies-june-2020.js';
import { sellersIdle2020 } from './defs/sellers-idle-2020.js';
import { quietExamStudents } from './defs/quiet-exam-students.js';
import { studentsUnknownDepartments } from './defs/students-unknown-departments.js';
import { topGradeLowestCourse } from './defs/top-grade-lowest-course.js';
import { productLatestOrders } from './defs/product-latest-orders.js';
import { runningGamesTotal } from './defs/running-games-total.js';
import { companyMedianSalaries } from './defs/company-median-salaries.js';
import { medianFromFrequencies } from './defs/median-from-frequencies.js';
import { mostVotedCandidate } from './defs/most-voted-candidate.js';
import { bestAnswerRateQuestion } from './defs/best-answer-rate-question.js';
import { threeMonthSalaryTotals } from './defs/three-month-salary-totals.js';
import { departmentStudentCounts } from './defs/department-student-counts.js';
import { friendAcceptanceRate } from './defs/friend-acceptance-rate.js';
import { planeShortestDistance } from './defs/plane-shortest-distance.js';
import { lineShortestDistance } from './defs/line-shortest-distance.js';
import { secondDegreeFollowers } from './defs/second-degree-followers.js';
import { departmentVsCompanyPay } from './defs/department-vs-company-pay.js';
import { studentsByContinentPivot } from './defs/students-by-continent-pivot.js';
import { productTotalQuantity } from './defs/product-total-quantity.js';
import { largestProjectTeams } from './defs/largest-project-teams.js';
import { mostExperiencedOnProject } from './defs/most-experienced-on-project.js';
import { topRevenueSellers } from './defs/top-revenue-sellers.js';
import { s8NotIphoneBuyers } from './defs/s8-not-iphone-buyers.js';
import { installDayOneRetention } from './defs/install-day-one-retention.js';
import { unpopularBooksLastYear } from './defs/unpopular-books-last-year.js';
import { firstLoginDailyCount } from './defs/first-login-daily-count.js';
import { yesterdayReportReasons } from './defs/yesterday-report-reasons.js';
import { activeBusinessesAboveAverage } from './defs/active-businesses-above-average.js';
import { platformSpendSplit } from './defs/platform-spend-split.js';
import { footballTournamentPoints } from './defs/football-tournament-points.js';
import { taskOutcomeStreaks2019 } from './defs/task-outcome-streaks-2019.js';
import { distinctCommentsPerPost } from './defs/distinct-comments-per-post.js';
import { friendPagesForUserOne } from './defs/friend-pages-for-user-one.js';
import { logIdContinuousRanges } from './defs/log-id-continuous-ranges.js';
import { november2019WeatherTypes } from './defs/november-2019-weather-types.js';
import { reportedSpamDailyRemoval } from './defs/reported-spam-daily-removal.js';
import { userSessions30DayWindow } from './defs/user-sessions-30-day-window.js';
import { multiArticleDailyViewers } from './defs/multi-article-daily-viewers.js';
import { secondSaleFavoriteBrand } from './defs/second-sale-favorite-brand.js';
import { groupTournamentWinners } from './defs/group-tournament-winners.js';
import { monthlyApprovalsChargebacks } from './defs/monthly-approvals-chargebacks.js';
import { runningTotalByGender } from './defs/running-total-by-gender.js';
import { adsClickThroughRate } from './defs/ads-click-through-rate.js';
import { transactionsPerVisitHistogram } from './defs/transactions-per-visit-histogram.js';
import { activitiesNeitherMostNorLeast } from './defs/activities-neither-most-nor-least.js';
import { invoiceTrustedContacts } from './defs/invoice-trusted-contacts.js';
import { secondLatestUserActivity } from './defs/second-latest-user-activity.js';
import { salesSplitByCalendarYear } from './defs/sales-split-by-calendar-year.js';
import { boughtAAndBNeverC } from './defs/bought-a-and-b-never-c.js';
import { npvLookupMissingAsZero } from './defs/npv-lookup-missing-as-zero.js';
import { sessionLengthBinsChart } from './defs/session-length-bins-chart.js';
import { fiveDayLoginStreak } from './defs/five-day-login-streak.js';
import { rectangleCornerPairs } from './defs/rectangle-corner-pairs.js';
import { companyMaxSalaryTax } from './defs/company-max-salary-tax.js';
import { weekdayUnitsByCategory } from './defs/weekday-units-by-category.js';
import { countriesAboveGlobalCallAverage } from './defs/countries-above-global-call-average.js';
import { juneJuly2020BigSpenders } from './defs/june-july-2020-big-spenders.js';
import { monthlySalesCleanProductNames } from './defs/monthly-sales-clean-product-names.js';
import { userCreditAfterTransfers } from './defs/user-credit-after-transfers.js';
import { monthlyBigInvoiceOrders } from './defs/monthly-big-invoice-orders.js';
import { missingCustomerIds } from './defs/missing-customer-ids.js';
import { countryTeamTriplets } from './defs/country-team-triplets.js';
import { hopperMonthlyDriversRides } from './defs/hopper-monthly-drivers-rides.js';
import { hopperWorkingDriverShare } from './defs/hopper-working-driver-share.js';
import { hopperRollingRideAverages } from './defs/hopper-rolling-ride-averages.js';
import { productInvoiceTotals } from './defs/product-invoice-totals.js';
import { callPairsBothDirections } from './defs/call-pairs-both-directions.js';
import { chestAndBoxFruitTotals } from './defs/chest-and-box-fruit-totals.js';
import { overlappingIpLogins } from './defs/overlapping-ip-logins.js';
import { missingSubtaskRuns } from './defs/missing-subtask-runs.js';
import { productPricePerStorePivot } from './defs/product-price-per-store-pivot.js';
import { grandSlamTitleCounts } from './defs/grand-slam-title-counts.js';
import { adFreePlaybackSessions } from './defs/ad-free-playback-sessions.js';
import { interviewCandidatesMedals } from './defs/interview-candidates-medals.js';
import { positiveRevenue2021 } from './defs/positive-revenue-2021.js';
import { leagueStatisticsTable } from './defs/league-statistics-table.js';
import { suspiciousBankAccounts } from './defs/suspicious-bank-accounts.js';
import { weekdayMonthDateLabels } from './defs/weekday-month-date-labels.js';
import { imbalancedOrderQuantities } from './defs/imbalanced-order-quantities.js';
import { sameSalaryTeams } from './defs/same-salary-teams.js';
import { friendLikedPagePicks } from './defs/friend-liked-page-picks.js';
import { listeningBuddyRecommendations } from './defs/listening-buddy-recommendations.js';
import { similarListeningFriends } from './defs/similar-listening-friends.js';
import { rapidConfirmationRequests } from './defs/rapid-confirmation-requests.js';
import { strongFriendshipsThreeCommon } from './defs/strong-friendships-three-common.js';
import { maxCommonFollowerPairs } from './defs/max-common-follower-pairs.js';
import { samePersonFirstLastCall } from './defs/same-person-first-last-call.js';
import { schoolCutoffScores } from './defs/school-cutoff-scores.js';
import { experimentsPerPlatformGrid } from './defs/experiments-per-platform-grid.js';
import { seniorsJuniorsHireCounts } from './defs/seniors-juniors-hire-counts.js';
import { seniorsJuniorsHiredIds } from './defs/seniors-juniors-hired-ids.js';
import { unstreamed2021Subscribers } from './defs/unstreamed-2021-subscribers.js';
import { lowQualityProblems } from './defs/low-quality-problems.js';
import { acceptedInterviewCandidates } from './defs/accepted-interview-candidates.js';
import { storeMemberCategories } from './defs/store-member-categories.js';
import { accountRunningBalance } from './defs/account-running-balance.js';
import { winnerUniversityExcellentCount } from './defs/winner-university-excellent-count.js';
import { richCustomerCount } from './defs/rich-customer-count.js';
import { dropTypeOneOrders } from './defs/drop-type-one-orders.js';
import { busiestAirportByTraffic } from './defs/busiest-airport-by-traffic.js';
import { buildPolynomialEquation } from './defs/build-polynomial-equation.js';
import { discountEligibleUserCount } from './defs/discount-eligible-user-count.js';
import { repeatPurchaseWithinWeek } from './defs/repeat-purchase-within-week.js';
import { discountEligibleUserIds } from './defs/discount-eligible-user-ids.js';
import { driverAsPassengerCount } from './defs/driver-as-passenger-count.js';
import { storePriceDynamicPivot } from './defs/store-price-dynamic-pivot.js';
import { storePriceUnpivot } from './defs/store-price-unpivot.js';
import { busPassengersFirstBus } from './defs/bus-passengers-first-bus.js';
import { busPassengersWithCapacity } from './defs/bus-passengers-with-capacity.js';
import { twoColumnsSortedIndependently } from './defs/two-columns-sorted-independently.js';
import { longestWinStreakPerPlayer } from './defs/longest-win-streak-per-player.js';
import { globalRankingChange } from './defs/global-ranking-change.js';
import { postTopicsByKeyword } from './defs/post-topics-by-keyword.js';
import { threeOrdersConsecutiveYears } from './defs/three-orders-consecutive-years.js';
import { weekendVsWorkingTasks } from './defs/weekend-vs-working-tasks.js';
import { genderCycleOrder } from './defs/gender-cycle-order.js';
import { cityPeakTemperatureFirstDay } from './defs/city-peak-temperature-first-day.js';
import { topSpendProductPerUser } from './defs/top-spend-product-per-user.js';
import { userTotalSpendingRanked } from './defs/user-total-spending-ranked.js';
import { leagueHomeAwayFixtures } from './defs/league-home-away-fixtures.js';
import { departmentRankPercentage } from './defs/department-rank-percentage.js';
import { topInvoiceLines } from './defs/top-invoice-lines.js';
import { salespersonInfluenceTotals } from './defs/salesperson-influence-totals.js';
import { olympicMedalTableSort } from './defs/olympic-medal-table-sort.js';
import { coffeeDrinkFillForward } from './defs/coffee-drink-fill-forward.js';
import { deductionEmployeesRoundedMinutes } from './defs/deduction-employees-rounded-minutes.js';
import { strictlyRisingYearlyPurchases } from './defs/strictly-rising-yearly-purchases.js';
import { metalNonmetalBondPairs } from './defs/metal-nonmetal-bond-pairs.js';
import { mergedHallBookings } from './defs/merged-hall-bookings.js';
import { nameWithProfessionInitial } from './defs/name-with-profession-initial.js';
import { currentSalaryTextMax } from './defs/current-salary-text-max.js';
import { spotifyArtistOccurrences } from './defs/spotify-artist-occurrences.js';
import { immediateSharePerOrderDate } from './defs/immediate-share-per-order-date.js';
import { bikeLastRideEnd } from './defs/bike-last-ride-end.js';
import { repeatBuyersWithinSevenDays } from './defs/repeat-buyers-within-seven-days.js';
import { risingAmountDayStreaks } from './defs/rising-amount-day-streaks.js';
import { friendPopularityPercentage } from './defs/friend-popularity-percentage.js';
import { bullBearWordFileCounts } from './defs/bull-bear-word-file-counts.js';
import { longestConsecutiveDayStreakCustomers } from './defs/longest-consecutive-day-streak-customers.js';
import { flightBookedWaitlistCounts } from './defs/flight-booked-waitlist-counts.js';
import { flightTicketConfirmedWaitlist } from './defs/flight-ticket-confirmed-waitlist.js';
import { splitVoteElectionWinners } from './defs/split-vote-election-winners.js';
import { userTotalTraveledDistance } from './defs/user-total-traveled-distance.js';
import { highestSalariesDeptGap } from './defs/highest-salaries-dept-gap.js';
import { stepsThreeDayRollingAverage } from './defs/steps-three-day-rolling-average.js';
import { sixMinuteIntervalOrders } from './defs/six-minute-interval-orders.js';
import { offBrandItemSellers } from './defs/off-brand-item-sellers.js';
import { symmetricCoordinatePairs } from './defs/symmetric-coordinate-pairs.js';
import { cityPeakCallingHours } from './defs/city-peak-calling-hours.js';
import { compressedMeanItemsPerOrder } from './defs/compressed-mean-items-per-order.js';
import { thirdTransactionBeatsFirstTwo } from './defs/third-transaction-beats-first-two.js';
import { expensiveCitiesAboveOverallAverage } from './defs/expensive-cities-above-overall-average.js';
import { largestDepartmentManagers } from './defs/largest-department-managers.js';
import { classScoreSpread } from './defs/class-score-spread.js';
import { refinanceAndMortgageUsers } from './defs/refinance-and-mortgage-users.js';
import { topThreeWineriesByCountry } from './defs/top-three-wineries-by-country.js';
import { fridayPurchasesNovember2023 } from './defs/friday-purchases-november-2023.js';
import { everyFridaySpendNovember2023 } from './defs/every-friday-spend-november-2023.js';
import { viewersTurnedStreamers } from './defs/viewers-turned-streamers.js';
import { threeToppingPizzaCosts } from './defs/three-topping-pizza-costs.js';
import { dataScientistSkillCandidates } from './defs/data-scientist-skill-candidates.js';
import { maximizeItemsPrimeFirstWarehouse } from './defs/maximize-items-prime-first-warehouse.js';
import { triangleTypeBySideLengths } from './defs/triangle-type-by-side-lengths.js';
import { treeNodeRootLeafInnerLabels } from './defs/tree-node-root-leaf-inner-labels.js';
import { topFraudScorePerState } from './defs/top-fraud-score-per-state.js';
import { snapsTimeSplitByAgeBucket } from './defs/snaps-time-split-by-age-bucket.js';
import { projectWorkloadAboveTeamAverage } from './defs/project-workload-above-team-average.js';
import { friendPairsWithoutMutualFriend } from './defs/friend-pairs-without-mutual-friend.js';
import { dotcomDomainEmailCounts } from './defs/dotcom-domain-email-counts.js';
import { sameTypeSessionsWithin12Hours } from './defs/same-type-sessions-within-12-hours.js';
import { trappedRainWaterTotal } from './defs/trapped-rain-water-total.js';
import { february2024TopHashtags } from './defs/february-2024-top-hashtags.js';
import { februaryBurstyPosters } from './defs/february-bursty-posters.js';
import { february2024TopThreeHashtags } from './defs/february-2024-top-three-hashtags.js';
import { fridayPremiumVipSpendByWeek } from './defs/friday-premium-vip-spend-by-week.js';
import { threeLongestCallsPerDirection } from './defs/three-longest-calls-per-direction.js';
import { fleetServerUptimeDays } from './defs/fleet-server-uptime-days.js';
import { longestFreeSeatRuns } from './defs/longest-free-seat-runs.js';
import { tweetsBreakingPostingRules } from './defs/tweets-breaking-posting-rules.js';
import { bitwisePermissionsSummary } from './defs/bitwise-permissions-summary.js';
import { productYoySpendGrowth } from './defs/product-yoy-spend-growth.js';
import { customerPurchaseLoyaltyProfile } from './defs/customer-purchase-loyalty-profile.js';
import { ceoSubordinateLevels } from './defs/ceo-subordinate-levels.js';
import { pointsTableSharedPositions } from './defs/points-table-shared-positions.js';
import { pointsTableTiers } from './defs/points-table-tiers.js';
import { employeeTaskHoursAndPeakOverlap } from './defs/employee-task-hours-and-peak-overlap.js';
import { parkingFeesHourlyRateAndMainLot } from './defs/parking-fees-hourly-rate-and-main-lot.js';
import { verifiedOnDayAfterSignup } from './defs/verified-on-day-after-signup.js';
import { allAInEveryMajorCourse } from './defs/all-a-in-every-major-course.js';
import { topStudentsMandatoryElectiveGpa } from './defs/top-students-mandatory-elective-gpa.js';
import { citiesListedPerState } from './defs/cities-listed-per-state.js';
import { overlappingShiftPairs } from './defs/overlapping-shift-pairs.js';
import { shiftOverlapPeakAndMinutes } from './defs/shift-overlap-peak-and-minutes.js';
import { bestCandidatePerProjectScore } from './defs/best-candidate-per-project-score.js';
import { categoryDiscountFinalPrice } from './defs/category-discount-final-price.js';
import { topDriverPerFuelType } from './defs/top-driver-per-fuel-type.js';
import { seasonTablePositions } from './defs/season-table-positions.js';
import { secretSantaGiftLoops } from './defs/secret-santa-gift-loops.js';
import { threeDigitRunProducts } from './defs/three-digit-run-products.js';
import { stateCitiesMatchingFirstLetter } from './defs/state-cities-matching-first-letter.js';
import { deptSecondSalaryEarners } from './defs/dept-second-salary-earners.js';
import { unratedBooksList } from './defs/unrated-books-list.js';
import { titleCaseWordsSpaces } from './defs/title-case-words-spaces.js';
import { halfTimePassDominance } from './defs/half-time-pass-dominance.js';
import { longestTeammatePassRun } from './defs/longest-teammate-pass-run.js';
import { activeOrArchivedUsers } from './defs/active-or-archived-users.js';
import { allSalesBothLedgers } from './defs/all-sales-both-ledgers.js';
import { recentOrdersBothChannels } from './defs/recent-orders-both-channels.js';
import { usersOffGmail } from './defs/users-off-gmail.js';
import { customerOrdersLeftJoin } from './defs/customer-orders-left-join.js';
import { departmentTopEarnersBySalary } from './defs/department-top-earners-by-salary.js';
import { salariesOutside30k80k } from './defs/salaries-outside-30k-80k.js';
import { customersPositiveRevenue2021 } from './defs/customers-positive-revenue-2021.js';
import { triangleCheckXyz } from './defs/triangle-check-xyz.js';
import { naturalJoinEnrollments } from './defs/natural-join-enrollments.js';
import { employeesSalariesFullJoin } from './defs/employees-salaries-full-join.js';
import { departmentsWithEmployeesRightJoin } from './defs/departments-with-employees-right-join.js';
import { ordersExcludingStatuses } from './defs/orders-excluding-statuses.js';
import { employeesWithSalaryRows } from './defs/employees-with-salary-rows.js';
import { engineeringSalaryHike } from './defs/engineering-salary-hike.js';
import { deactivateAllSettings } from './defs/deactivate-all-settings.js';
import { userCategoryCrossJoin } from './defs/user-category-cross-join.js';

export const SQL_PROBLEMS: ReadonlyArray<SqlProblemDef> = [
  salaryRaise,
  deprecatedSettings,
  bigCountries,
  nonReferredCustomers,
  salariesOutsideRange,
  oddNonBoring,
  highestOrderCustomer,
  emailDuplicates,
  earningMoreThanManager,
  uniqueSubjects,
  largeClasses,
  lowBonus,
  visitorsWithoutPurchase,
  studentsAndCourses,
  topTravellers,
  warehouseVolume,
  searchQuality,
  excludedCategories,
  employeeDepartments,
  userCategoryPairs,
  orderCount,
  validTriangle,
  festivalBonus,
  confirmedSalaries,
  profitable2021,
  firstLogin,
  projectExperience,
  highReportManagers,
  followerCount,
  dailyLeads,
  workTime,
  actorDirectorDuos,
  callPairs,
  departmentTopSalary,
  averageSellingPrice,
  aAndBNotC,
  applesAndOranges,
  immediateDelivery,
  immediateFirstOrders,
  biggestSingleNumber,
  closestPoints,
  contestParticipation,
  teamScores,
  bankBalances,
  treeNodes,
  swapSeats,
  employeeSalaries,
  warmerDays,
  customerOrdersOverview,
  suggestedPages,
  freeSeatStreaks,
  q1OnlyProducts,
  missingSalaryRecords,
  uniqueIdLookup,
  booleanExpressions,
  overlappingLogins,
  peopleAndAddresses,
  customersWithoutOrders,
  saleProductNames,
  selfViewingAuthors,
  greenProducts,
  longPosts,
  richAccounts,
  machineProcessTime,
  managerReportStats,
  orphanedLowEarners,
  conditionCodes,
  oddIdBonus,
  swapSexValues,
  dedupeEmails,
  rearrangeProducts,
  latestLogin2020,
  allProductBuyers,
  noRedOrders,
  departmentTopThree,
  secondHighestSalary,
  nthHighestSalary,
  rankScores,
  consecutiveNumbers,
  tripsAndUsers,
  nextDayReturn,
  investments2016,
  stadiumBusyRuns,
  mostFriends,
  firstYearSales,
  dailyActiveUsers,
  buyers2019,
  priceOnDate,
  monthlyRevenuePivot,
  monthlyTransactions,
  lastToBoard,
  sevenDayRevenue,
  steadyHabits,
  februaryBulkProducts,
  topRaterAndFilm,
  tradingGainLoss,
  dailyProductList,
  validMemberEmails,
  tidyNameCase,
  homeDepartment,
  salaryBands,
  confirmationRate,
  oddEvenDaily,
  titleCaseHyphens,
  improvedStudents,
  simpleDotcomEmails,
  invalidIpv4LogCounts,
  serialNumberProducts,
  dnaSampleFlags,
  orgHierarchyBudgets,
  trialToPaidUsage,
  coPurchaseProductPairs,
  categoryPairCustomers,
  seasonalTopCategory,
  booksAllCopiesOut,
  threeReviewClimbers,
  covidRecoveryDays,
  fuelEfficiencyGain,
  goldenHourCustomers,
  churnRiskSubscribers,
  topPerformerCoursePairs,
  highTokenPrompters,
  consistentReactors,
  headReportsThreeLevels,
  overbookedMeetingWeeks,
  studySpiralCycles,
  storeInventoryImbalance,
  polarizedBookRatings,
  loyalCustomerTransactions,
  zombieAppSessions,
  recentThreeOrders,
  favouriteProductPerCustomer,
  biggestVisitGap,
  dailyTopTransactions,
  teamSizePerEmployee,
  firstLoginDevice,
  kidsMoviesJune2020,
  sellersIdle2020,
  quietExamStudents,
  studentsUnknownDepartments,
  topGradeLowestCourse,
  productLatestOrders,
  runningGamesTotal,
  companyMedianSalaries,
  medianFromFrequencies,
  mostVotedCandidate,
  bestAnswerRateQuestion,
  threeMonthSalaryTotals,
  departmentStudentCounts,
  friendAcceptanceRate,
  planeShortestDistance,
  lineShortestDistance,
  secondDegreeFollowers,
  departmentVsCompanyPay,
  studentsByContinentPivot,
  productTotalQuantity,
  largestProjectTeams,
  mostExperiencedOnProject,
  topRevenueSellers,
  s8NotIphoneBuyers,
  installDayOneRetention,
  unpopularBooksLastYear,
  firstLoginDailyCount,
  yesterdayReportReasons,
  activeBusinessesAboveAverage,
  platformSpendSplit,
  footballTournamentPoints,
  taskOutcomeStreaks2019,
  distinctCommentsPerPost,
  friendPagesForUserOne,
  logIdContinuousRanges,
  november2019WeatherTypes,
  reportedSpamDailyRemoval,
  userSessions30DayWindow,
  multiArticleDailyViewers,
  secondSaleFavoriteBrand,
  groupTournamentWinners,
  monthlyApprovalsChargebacks,
  runningTotalByGender,
  adsClickThroughRate,
  transactionsPerVisitHistogram,
  activitiesNeitherMostNorLeast,
  invoiceTrustedContacts,
  secondLatestUserActivity,
  salesSplitByCalendarYear,
  boughtAAndBNeverC,
  npvLookupMissingAsZero,
  sessionLengthBinsChart,
  fiveDayLoginStreak,
  rectangleCornerPairs,
  companyMaxSalaryTax,
  weekdayUnitsByCategory,
  countriesAboveGlobalCallAverage,
  juneJuly2020BigSpenders,
  monthlySalesCleanProductNames,
  userCreditAfterTransfers,
  monthlyBigInvoiceOrders,
  missingCustomerIds,
  countryTeamTriplets,
  hopperMonthlyDriversRides,
  hopperWorkingDriverShare,
  hopperRollingRideAverages,
  productInvoiceTotals,
  callPairsBothDirections,
  chestAndBoxFruitTotals,
  overlappingIpLogins,
  missingSubtaskRuns,
  productPricePerStorePivot,
  grandSlamTitleCounts,
  adFreePlaybackSessions,
  interviewCandidatesMedals,
  positiveRevenue2021,
  leagueStatisticsTable,
  suspiciousBankAccounts,
  weekdayMonthDateLabels,
  imbalancedOrderQuantities,
  sameSalaryTeams,
  friendLikedPagePicks,
  listeningBuddyRecommendations,
  similarListeningFriends,
  rapidConfirmationRequests,
  strongFriendshipsThreeCommon,
  maxCommonFollowerPairs,
  samePersonFirstLastCall,
  schoolCutoffScores,
  experimentsPerPlatformGrid,
  seniorsJuniorsHireCounts,
  seniorsJuniorsHiredIds,
  unstreamed2021Subscribers,
  lowQualityProblems,
  acceptedInterviewCandidates,
  storeMemberCategories,
  accountRunningBalance,
  winnerUniversityExcellentCount,
  richCustomerCount,
  dropTypeOneOrders,
  busiestAirportByTraffic,
  buildPolynomialEquation,
  discountEligibleUserCount,
  repeatPurchaseWithinWeek,
  discountEligibleUserIds,
  driverAsPassengerCount,
  storePriceDynamicPivot,
  storePriceUnpivot,
  busPassengersFirstBus,
  busPassengersWithCapacity,
  twoColumnsSortedIndependently,
  longestWinStreakPerPlayer,
  globalRankingChange,
  postTopicsByKeyword,
  threeOrdersConsecutiveYears,
  weekendVsWorkingTasks,
  genderCycleOrder,
  cityPeakTemperatureFirstDay,
  topSpendProductPerUser,
  userTotalSpendingRanked,
  leagueHomeAwayFixtures,
  departmentRankPercentage,
  topInvoiceLines,
  salespersonInfluenceTotals,
  olympicMedalTableSort,
  coffeeDrinkFillForward,
  deductionEmployeesRoundedMinutes,
  strictlyRisingYearlyPurchases,
  metalNonmetalBondPairs,
  mergedHallBookings,
  nameWithProfessionInitial,
  currentSalaryTextMax,
  spotifyArtistOccurrences,
  immediateSharePerOrderDate,
  bikeLastRideEnd,
  repeatBuyersWithinSevenDays,
  risingAmountDayStreaks,
  friendPopularityPercentage,
  bullBearWordFileCounts,
  longestConsecutiveDayStreakCustomers,
  flightBookedWaitlistCounts,
  flightTicketConfirmedWaitlist,
  splitVoteElectionWinners,
  userTotalTraveledDistance,
  highestSalariesDeptGap,
  stepsThreeDayRollingAverage,
  sixMinuteIntervalOrders,
  offBrandItemSellers,
  symmetricCoordinatePairs,
  cityPeakCallingHours,
  compressedMeanItemsPerOrder,
  thirdTransactionBeatsFirstTwo,
  expensiveCitiesAboveOverallAverage,
  largestDepartmentManagers,
  classScoreSpread,
  refinanceAndMortgageUsers,
  topThreeWineriesByCountry,
  fridayPurchasesNovember2023,
  everyFridaySpendNovember2023,
  viewersTurnedStreamers,
  threeToppingPizzaCosts,
  dataScientistSkillCandidates,
  maximizeItemsPrimeFirstWarehouse,
  triangleTypeBySideLengths,
  treeNodeRootLeafInnerLabels,
  topFraudScorePerState,
  snapsTimeSplitByAgeBucket,
  projectWorkloadAboveTeamAverage,
  friendPairsWithoutMutualFriend,
  dotcomDomainEmailCounts,
  sameTypeSessionsWithin12Hours,
  trappedRainWaterTotal,
  february2024TopHashtags,
  februaryBurstyPosters,
  february2024TopThreeHashtags,
  fridayPremiumVipSpendByWeek,
  threeLongestCallsPerDirection,
  fleetServerUptimeDays,
  longestFreeSeatRuns,
  tweetsBreakingPostingRules,
  bitwisePermissionsSummary,
  productYoySpendGrowth,
  customerPurchaseLoyaltyProfile,
  ceoSubordinateLevels,
  pointsTableSharedPositions,
  pointsTableTiers,
  employeeTaskHoursAndPeakOverlap,
  parkingFeesHourlyRateAndMainLot,
  verifiedOnDayAfterSignup,
  allAInEveryMajorCourse,
  topStudentsMandatoryElectiveGpa,
  citiesListedPerState,
  overlappingShiftPairs,
  shiftOverlapPeakAndMinutes,
  bestCandidatePerProjectScore,
  categoryDiscountFinalPrice,
  topDriverPerFuelType,
  seasonTablePositions,
  secretSantaGiftLoops,
  threeDigitRunProducts,
  stateCitiesMatchingFirstLetter,
  deptSecondSalaryEarners,
  unratedBooksList,
  titleCaseWordsSpaces,
  halfTimePassDominance,
  longestTeammatePassRun,
  activeOrArchivedUsers,
  allSalesBothLedgers,
  recentOrdersBothChannels,
  usersOffGmail,
  customerOrdersLeftJoin,
  departmentTopEarnersBySalary,
  salariesOutside30k80k,
  customersPositiveRevenue2021,
  triangleCheckXyz,
  naturalJoinEnrollments,
  employeesSalariesFullJoin,
  departmentsWithEmployeesRightJoin,
  ordersExcludingStatuses,
  employeesWithSalaryRows,
  engineeringSalaryHike,
  deactivateAllSettings,
  userCategoryCrossJoin,
];

export function sqlProblem(id: string): SqlProblemDef | undefined {
  return SQL_PROBLEMS.find((p) => p.id === id);
}
