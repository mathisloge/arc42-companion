module;
#include <boost/asio/experimental/channel_error.hpp>
#include <boost/system/system_error.hpp>
#include <comms/ErrorStatus.h>
#include <exec/when_any.hpp>
#include <proto/field/DispenseResultCommon.h>
#include <proto/field/ErrorCodeCommon.h>
#include <proto/field/LedEffectCommon.h>
#include <spdlog/spdlog.h>
#include <stdexec/execution.hpp>

module cm;
import std;
import cm.core;

namespace cm {

namespace {
// These follow the reply times in protocol.adoc. Each has to be longer than the Pod's worst case.
constexpr std::chrono::milliseconds kLoadCellActionTimeout = 2s;
// The Pod reads the load cell over I2C on its protocol thread before it replies to these.
constexpr std::chrono::milliseconds kActionAckTimeout = 500ms;
constexpr std::chrono::milliseconds kLoadCellWeightTimeout = 500ms;
// This reply can wait behind such a read.
constexpr std::chrono::milliseconds kEmergencyStopAckTimeout = 500ms;
constexpr std::chrono::milliseconds kHighlightAckTimeout = 100ms;
// The Pod stops a pour after 30 s at the latest and then measures it at rest.
constexpr std::chrono::milliseconds kDispenseFinishedTimeout = 35s;
// The dispenser has to stop first, then the Pod measures at rest.
constexpr std::chrono::milliseconds kCalibrationAllowance = 3s;
} // namespace
